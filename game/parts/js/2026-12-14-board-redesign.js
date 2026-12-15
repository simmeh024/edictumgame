/* ───────── The Community Board, redesigned (14 December 2026) ─────────
   phpBB and Tweakers were the model (docs/community-board.md › The 2026-12-14 redesign). Every board has a page of its
   own, and the front page is an index of them in categories:
     General       General discussion, Suggestions, Off-topic, the World Assembly Council (its seats, Envoys and Chair
                   only; shown locked to everyone else) and the Colloquium Conditorum (its own page, #colloquium)
     The Chancery  Chancery Club members and Founding Supporters
     Your alliance the board of an alliance that built an Alliance Hall, for its members only
     Regions       one board for every region, the player's own always on top, each with its kinds as sub-boards
     Staff         Admins & Moderators, and Ambassadors & Mentors: shown only to the roles each names
   Each board's row: an icon in the board's colour (a region's is its Assembly colour, CHAT_DEL_COLORS; filled when
   something was posted since the player last looked), its topics and posts, and its last post.
   A board's page (#community/<board>): its topics as one-line rows (Tweakers): a state icon, the kind as a prefix, the
   title, who started it, the time of the last reply and the count of replies, 30 to a page, the pinned ones on top.
   Keeping it light (the owner's rule, 14 Dec 2026):
   - the index is drawn from the boards' small summary documents alone (cb/<board> {n, r, la, lp: the last post}),
     painted first from this device's copy of them, then from the server;
   - a board's page is one query of 30 (and its pinned topics once), its first page kept on the device too, so it
     opens at once; the next page is fetched while the player reads this one;
   - a topic is fetched the moment the pointer rests on its row;
   - rows read no presence: who is online shows inside a topic, for the posts on screen;
   - the quick links (new, unanswered, active today …) read the boards' latest topics only when one is opened. */

/* the boards that are no region's, besides General discussion, the Chancery and the Colloquium (functions/board.js) */
const CB_HLP={id:'help',name:'Help'},CB_SUG={id:'suggestions',name:'Suggestions'},CB_OFF={id:'offtopic',name:'Off-topic'},CB_WAC={id:'council',name:'World Assembly Council'},
  CB_STF={id:'staff',name:'Admins & Moderators'},CB_AMM={id:'ambmentors',name:'Ambassadors & Mentors'},CB_CCB={id:'colloquium',name:'Colloquium Conditorum'};
const CB_XTRA=[CB_HLP,CB_SUG,CB_OFF,CB_WAC,CB_STF,CB_AMM];
const CB_DESC={general:'Introductions, questions, stories and chat for every nation, whatever its region.',
  help:'Stuck? Ask how anything in Edictum works. Mentors and Ambassadors answer here, and the best answer is marked.',
  suggestions:'Ideas for the game: what you would add or change, and why.',
  offtopic:'Anything that is not Edictum: football, recipes, the weather where you are.',
  council:'The Council’s own board: matters, statements and quiet diplomacy between the regions’ seats.',
  colloquium:'Ask the creator of Edictum: questions are voted up and answered in sessions.',
  chancery:'A private board for Chancery Club members and Founding Supporters.',
  staff:'Reports, bans, rule changes and the hand-over between shifts.',
  ambmentors:'Welcoming new nations, mentor matches and the questions players keep asking.'};
const CB_LOCKW={council:'Only Delegates, Envoys and the Council Chair',chancery:'Members only',staff:'Only admins and moderators',ambmentors:'Only Ambassadors, Mentors and staff'};
/* the kinds a region's board is split into on its page (its sub-boards) */
const CB_SUBS=['trade','diplomacy','war','help'];
const CB_NOREG=new Set(['general','help','suggestions','offtopic','council','colloquium','chancery','staff','ambmentors']);

/* ── who may open which board (the server and firestore.rules hold the same tests) ── */
function cbAmmOk(){return cbStaff()||(typeof isAmbId==='function'&&isAmbId(S.uid))||(typeof isMentorId==='function'&&isMentorId(S.uid));}
function cbWacOk(){return cbStaff()||cbWacSeat();}
/* a Delegate or Envoy at the Council, or its Chair: as the game knows it (the Council's public record, council/state) */
function cbWacSeat(){try{if(typeof wacPubLoad==='function')wacPubLoad();return !!(wacSeated()||wacSeatReg()||wacEnvoyReg()||wacIsChair());}catch(e){return false;}}
/* the boards the New topic form offers, before the regions */
function cbFormBoards(sel){
  const o=[[CB_GEN.id,'General discussion (every region)'],[CB_HLP.id,'Help (questions about the game)'],[CB_SUG.id,'Suggestions'],[CB_OFF.id,'Off-topic']].concat(cbWacOk()?[[CB_WAC.id,'World Assembly Council (Delegates, Envoys and Chair)']]:[],
    cbChancery()?[[CB_CH.id,'The Chancery (members)']]:[],cbStaff()?[[CB_STF.id,'Admins & Moderators (staff)']]:[],cbAmmOk()?[[CB_AMM.id,'Ambassadors & Mentors']]:[]);
  return o.map(([k,l])=>`<option value="${k}"${k===sel?' selected':''}>${esc(l)}</option>`).join('');
}
cbBoardOk=(f=>function(reg){
  if(reg===CB_HLP.id||reg===CB_SUG.id||reg===CB_OFF.id)return true;
  if(reg===CB_WAC.id)return cbWacOk();
  if(reg===CB_STF.id)return cbStaff();
  if(reg===CB_AMM.id)return cbAmmOk();
  if(cbAlBoard(reg))return cbAlOk(reg);
  return f.apply(this,arguments);})(cbBoardOk);
/* a board's name: a region's, or one of the others */
function cbBoardName(reg){
  const B=[CB_GEN,CB_CH,CB_CCB].concat(CB_XTRA).find(x=>x.id===reg);if(B)return B.name;
  if(cbAlBoard(reg))return cbAlName(reg);
  return REG_BY_ID[reg]?REG_BY_ID[reg].name:'a board';}
/* a board's colour: a region's Assembly colour; the others the game's own */
function cbBoardCol(reg){
  if(typeof CHAT_DEL_COLORS==='object'&&CHAT_DEL_COLORS[reg])return CHAT_DEL_COLORS[reg];
  return {chancery:'#a2782c',council:'#6a3db3',staff:'#6a3db3',ambmentors:'#2f6fae',colloquium:'#7a5a2a'}[reg]||'';
}

/* ── the player's visits: what counts as new on the index ──
   edictum.cbVisit.<uid> {p: the visit before this one, c: this one}: a visit begins when the board is opened after
   CB_VISIT_GAP away. edictum.cbBSeen.<uid> {board: when its page was last opened}. */
const CB_VISIT_GAP=30*60e3;
function cbVisitKey(){return 'edictum.cbVisit.'+(S.uid||'-');}
function cbVisit(){
  const k=cbVisitKey();if(CB.vis&&CB.vis.k===k)return CB.vis;
  let o=null;try{o=JSON.parse(localStorage.getItem(k)||'null');}catch(e){}
  const now=Date.now(),c=o&&Number(o.c)||0,p=o&&Number(o.p)||0;
  CB.vis=now-c>CB_VISIT_GAP?{k,p:c||now,c:now}:{k,p:p||c,c:now};
  try{localStorage.setItem(k,JSON.stringify({p:CB.vis.p,c:now}));}catch(e){}
  /* and the topics' own New marks count from the first visit too (cbSeenAll keeps that time once) */
  if(typeof cbSeenAll==='function')cbSeenAll();
  return CB.vis;
}
function cbBSeen(){
  const k='edictum.cbBSeen.'+(S.uid||'-');if(CB.bseen&&CB.bseen.k===k)return CB.bseen.m;
  let o=null;try{o=JSON.parse(localStorage.getItem(k)||'null');}catch(e){}
  CB.bseen={k,m:o&&typeof o==='object'&&!Array.isArray(o)?o:{}};return CB.bseen.m;
}
function cbBSeenMark(reg){const m=cbBSeen();m[reg]=Date.now();try{localStorage.setItem(CB.bseen.k,JSON.stringify(m));}catch(e){}}
/* something on the board the player has not seen: posted since their last visit and since they last opened it */
function cbBoardNew(reg){
  const m=CB.meta[reg]||{},la=Number(m.la)||0,lp=m.lp&&typeof m.lp==='object'?m.lp:null;
  if(!la||(lp&&lp.a&&lp.a===S.uid))return false;
  return la>Math.max(cbVisit().p,Number(cbBSeen()[reg])||0);
}
function cbReadEvery(){
  const m=cbBSeen(),now=Date.now();for(const k of Object.keys(CB.meta||{}))m[k]=now;try{localStorage.setItem(CB.bseen.k,JSON.stringify(m));}catch(e){}
  cbSeenAll();CB.seenBase=now;CB.seen={};cbSeenKeep();cbReadAll();render();toast('Every board is marked read.');
}

/* ── this device's copy of the boards' summaries and of a few first pages, so the board opens at once ── */
const LS_CBM='edictum.cbMeta',LS_CBPG='edictum.cbPages',CB_PG_KEEP=8;
function cbMetaCached(){
  if(CB.metaC)return;CB.metaC=true;if(Object.keys(CB.meta||{}).length)return;
  try{const o=JSON.parse(localStorage.getItem(LS_CBM)||'null');if(o&&o.m&&typeof o.m==='object')CB.meta=o.m;}catch(e){}
}
let cbMetaT=0;
function cbMetaKeep(){clearTimeout(cbMetaT);cbMetaT=setTimeout(()=>{try{localStorage.setItem(LS_CBM,JSON.stringify({at:Date.now(),m:CB.meta}));}catch(e){}},1500);}
/* a row's fields only: no words, flag or arms (a row never shows them) */
function cbSlim(d){const o={};for(const k of ['a','nm','rg','st','of','as','rl','ti','tg','t','la','rc','pn','lk','hd','lr','ta','mq','mh','sv','pl','ss','ps','dl','nh','vw','up'])if(d[k]!==undefined)o[k]=d[k];o.x='';return o;}
function cbPgCache(key){try{const o=JSON.parse(localStorage.getItem(LS_CBPG)||'null');const e=o&&o[key];return e&&Array.isArray(e.l)?e:null;}catch(e){return null;}}
function cbPgKeep(key,list,pins){
  try{const o=JSON.parse(localStorage.getItem(LS_CBPG)||'null')||{};o[key]={at:Date.now(),l:list,p:pins};
    const ks=Object.keys(o).sort((a,b)=>(o[b].at||0)-(o[a].at||0));for(const k of ks.slice(CB_PG_KEEP))delete o[k];
    localStorage.setItem(LS_CBPG,JSON.stringify(o));}catch(e){}
}

/* ── a board's page ──
   CB.bd {reg, tg: a kind (a region's sub-board) or '', so: 'la' last reply | 't' newest | 'rc' most replies,
   per: days (0 every topic), pg: the page, at: [the value each page starts after]} */
const CB_SORTS=[['la','Last reply'],['t','Newest topics'],['rc','Most replies']],CB_PERS=[[0,'Every topic'],[1,'The last day'],[7,'The last week'],[30,'The last month'],[365,'The last year']];
function cbBdOpen(reg,o){
  if(!cbBoardOk(reg))return false;o=o||{};
  cbCloseTopic();CB.form=false;CB.ql='';CB.sq='';
  const was=CB.bd;CB.bd={reg,tg:CB_TAG[o.tg]&&o.tg!=='general'?o.tg:'',so:was&&was.reg===reg&&!o.reset?was.so:'la',per:was&&was.reg===reg&&!o.reset?was.per:0,pg:1,at:[]};
  cbBSeenMark(reg);
  try{history.replaceState(null,'','#community/'+reg);}catch(e){}
  return true;
}
function cbBdClose(){cbPgDrop();CB.bd=null;}
function cbPgKey(B){return [B.reg,B.tg,B.so,B.per,B.pg].join('|');}
function cbPgDrop(){const P=CB.pg;if(P)P.off.forEach(f=>{try{f();}catch(e){}});CB.pg=null;}
/* the query for a page of the board (the kind and the period need firestore.indexes.json's (tg, field) indexes) */
function cbPgQuery(B,after){
  /* the board's stamps are the server's wall clock (functions/board.js), never a region's own time */
  const f=B.so,now=Date.now(),per=B.so!=='rc'&&B.per>0?now-B.per*DAY:0;
  let q=S.db.collection('cb/'+B.reg+'/posts');
  if(B.tg)q=q.where('tg','==',B.tg);
  if(per)q=q.where(f,'>',per);
  q=q.orderBy(f,'desc');
  if(after!=null)q=q.startAfter(after);
  return q.limit(CB_PAGE);
}
function cbPgLoad(){
  const B=CB.bd;if(!B||!S.db)return;const key=cbPgKey(B);if(CB.pg&&CB.pg.key===key)return;
  cbPgDrop();
  const pre=CB.pgNext&&CB.pgNext.key===key?CB.pgNext:null,c=B.pg===1&&!pre?cbPgCache(key):null;
  const P=CB.pg={key,list:pre?pre.list:c?c.l.map(x=>cbPost(x.id,x.d)).filter(Boolean):null,pins:c&&Array.isArray(c.p)?c.p.map(x=>cbPost(x.id,x.d)).filter(Boolean):[],more:pre?pre.more:false,err:'',off:[],cached:!!c||!!pre};
  CB.pgNext=null;
  const up=()=>{if(S.view==='community'&&CB.bd===B)quietRender();};
  P.off.push(cbPgQuery(B,B.pg>1?B.at[B.pg-2]:null).as('board.page').onSnapshot(qs=>{
    const docs=qs.docs;P.list=docs.map(d=>cbPost(d.id,d.data())).filter(Boolean);P.more=qs.size>=CB_PAGE;P.cached=false;P.raw=docs.map(d=>({id:d.id,d:cbSlim(d.data()||{})}));
    if(B.pg===1&&!qs.fromCache)cbPgKeep(key,P.raw,P.praw||[]);
    up();cbPgPrefetch();},()=>{P.err='The board could not be loaded.';up();}));
  /* the pinned topics, on the first page of the whole board or of a kind */
  if(B.pg===1)P.off.push(S.db.collection('cb/'+B.reg+'/posts').where('pn','==',true).as('board.page-pins').onSnapshot(qs=>{
    P.pins=qs.docs.map(d=>cbPost(d.id,d.data())).filter(p=>p&&(!B.tg||p.tg===B.tg));P.praw=qs.docs.map(d=>({id:d.id,d:cbSlim(d.data()||{})}));up();},()=>{}));
}
/* the next page, fetched while the player reads this one (once the browser is idle) */
function cbPgPrefetch(){
  const B=CB.bd,P=CB.pg;if(!B||!P||!P.more||!P.list||!P.list.length||CB.pgNext)return;
  const nb={...B,pg:B.pg+1,at:B.at.slice(0,B.pg-1).concat(cbSortVal(P.list[P.list.length-1],B.so))},key=cbPgKey(nb);
  const go=()=>{if(CB.bd!==B||CB.pgNext)return;CB.pgNext={key,list:null,more:false};
    cbPgQuery(nb,nb.at[nb.pg-2]).get().then(qs=>{if(CB.pgNext&&CB.pgNext.key===key){CB.pgNext.list=qs.docs.map(d=>cbPost(d.id,d.data())).filter(Boolean);CB.pgNext.more=qs.size>=CB_PAGE;}},()=>{CB.pgNext=null;});};
  if(typeof requestIdleCallback==='function')requestIdleCallback(go,{timeout:2500});else setTimeout(go,800);
}
function cbSortVal(p,so){return so==='t'?p.t:so==='rc'?p.rc:p.la;}
function cbPgTurn(d){
  const B=CB.bd,P=CB.pg;if(!B||!P)return;
  if(d>0){if(!P.more||!P.list||!P.list.length)return;B.at=B.at.slice(0,B.pg-1).concat(cbSortVal(P.list[P.list.length-1],B.so));B.pg++;}
  else if(d<0){if(B.pg<=1)return;B.pg--;B.at=B.at.slice(0,B.pg-1);if(CB.pgNext)CB.pgNext=null;}
  else{B.pg=1;B.at=[];CB.pgNext=null;}
  render();const h=document.getElementById('cb-bd-top');if(h)try{h.scrollIntoView({block:'start'});}catch(e){}
}

/* ── the pieces of a row ── */
const CBX_I={
  bub:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5Z" fill="currentColor"/></svg>',
  info:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="currentColor"/><path d="M12 10.5v6M12 7.2v.1" stroke="var(--sheet)" stroke-width="2.2" stroke-linecap="round"/></svg>',
  lock:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  poll:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="12" width="4" height="8" rx="1" fill="currentColor"/><rect x="10" y="6" width="4" height="14" rx="1" fill="currentColor"/><rect x="16" y="9" width="4" height="11" rx="1" fill="currentColor"/></svg>',
  rep:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  board:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A1.5 1.5 0 0 1 4 14.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 8h8M8 11.5h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'};
const CB_HOT=25;
/* the time of the last reply: today's as 04:12, this year's as 13 Dec 22:05, older as 13 Dec 2025 */
function cbClock(t){
  if(!t)return '';const d=new Date(t),n=new Date(),p=v=>String(v).padStart(2,'0'),hm=p(d.getHours())+':'+p(d.getMinutes());
  const M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()];
  if(d.toDateString()===n.toDateString())return hm;
  return d.getFullYear()===n.getFullYear()?d.getDate()+' '+M+' '+hm:d.getDate()+' '+M+' '+d.getFullYear();
}
function cbCount(n){n=Number(n)||0;return n>=1e4?Math.round(n/1e3)+'K':n>=1e3?(Math.round(n/100)/10)+'K':String(n);}
/* what a row's icon says: an announcement or a sticky, locked, hot, new or read */
function cbRowState(p,nw){
  const ann=p.pn&&(p.of||p.as),hot=(p.rc||0)>=CB_HOT,un=!!(nw.n||nw.fresh);
  if(p.pn)return {k:'info',c:ann?'ann':'stk',l:ann?'Announcement':'Sticky'};
  if(p.lk)return {k:'lock',c:'lk',l:'Locked'};
  if(p.pl)return {k:'poll',c:un?'un':'rd',l:un?'Poll, new posts':'Poll'};
  return {k:'bub',c:hot?'hot':un?'un':'rd',l:(hot?'Hot topic':'Topic')+(un?', new posts':', no new posts')};
}

/* ── the index ── */
function cbQuick(){
  const w=cbWatchNews(),fw=CB.watch?[...CB.watch.values()].filter(x=>x.f===1).length:0;
  const L=[['new','New since your last visit',''],['unread','Unread',w?String(w):''],['un','Unanswered',''],['today','Active today',''],['mine','Your topics',''],['fw','Following',fw?String(fw):'']].concat(typeof cbBmList==='function'?[['bm','Bookmarks','']]:[]);
  return `<nav class="cbx-ql" aria-label="Quick links">${L.map(([k,l,n])=>`<button type="button" class="cbx-qlb${CB.ql===k?' on':''}" data-act="cbx-ql" data-v="${k}" aria-pressed="${CB.ql===k}">${esc(l)}${n?`<span class="cbx-qln">${n}</span>`:''}</button>`).join('')}</nav>`;
}
function cbIdxRow(reg,o){
  o=o||{};const m=CB.meta[reg]||{},ok=cbBoardOk(reg),col=cbBoardCol(reg),un=ok&&cbBoardNew(reg),n=Number(m.n)||0,posts=n+(Number(m.r)||0);
  const name=o.name||cbBoardName(reg),desc=o.desc!=null?o.desc:CB_DESC[reg]||'',mine=!!o.mine;
  const ic=`<span class="cbx-bi${un?' un':''}${col?' tint':''}"${col?` style="--bc:${col}"`:''} role="img" aria-label="${un?'New posts':'No new posts'}">${o.lock&&!ok?CBX_I.lock:CBX_I.board}</span>`;
  const href=o.href||'#community/'+reg,act=o.act||`data-act="cbx-bd" data-reg="${reg}"`;
  const title=ok||o.href?`<a class="cbx-bn" href="${href}" ${act}>${esc(name)}</a>`:`<span class="cbx-bn">${esc(name)}</span>`;
  const subs=o.subs&&ok?`<span class="cbx-sub">Sub-boards: ${CB_SUBS.map(k=>`<a href="#community/${reg}" data-act="cbx-bd" data-reg="${reg}" data-tg="${k}">${esc(CB_TAG[k])}</a>`).join(' · ')}</span>`:'';
  const lock=o.lock&&!ok?`<span class="cbx-lk">${CBX_I.lock}${esc(CB_LOCKW[reg]||'Members only')}${o.lockAct||''}</span>`:'';
  const lp=ok?cbLastPost(reg,m):null;
  /* a board with a page of its own (the Colloquium) opens its last post there */
  const last=lp?`<a class="cbx-lpt" href="${o.href?href:`#community/${reg}/${lp.tid}`}" ${o.href?act:`data-act="cb-topic" data-reg="${reg}" data-t="${lp.tid}" data-ti="${esc(lp.ti)}"`}>${esc(lp.ti)}</a><span class="cbx-lpb">by <b>${esc(lp.nm)}</b> · ${esc(rel(lp.t))}</span>`
    :`<span class="cbx-lpb">${ok&&!n?'No posts yet':o.lock&&!ok?'':'—'}</span>`;
  return `<div class="cbx-r${mine?' mine':''}${un?' un':''}"${mine?' aria-current="true"':''}>${ic}<div class="cbx-bm"><span class="cbx-bt">${title}${mine?'<span class="cbx-yours">Your region</span>':''}${o.tagHTML||''}</span>${desc?`<span class="cbx-bd">${esc(desc)}</span>`:''}${subs}${lock}</div>
    <span class="cbx-num"><span class="u-sr">Topics: </span>${fmt0(n)}</span><span class="cbx-num cbx-n2"><span class="u-sr">Posts: </span>${fmt0(posts)}</span><div class="cbx-lp"><span class="u-sr">Last post: </span>${last}</div></div>`;
}
/* the board's last post: on its summary (functions/board.js lp); a closed board's is not there, so its members fetch
   its newest topic once; a board whose summary predates lp, the same until its next post writes it */
function cbLastPost(reg,m){
  const lp=m&&m.lp&&typeof m.lp==='object'&&CB_ID.test(m.lp.tid||'')?m.lp:null;
  if(lp)return {tid:lp.tid,ti:String(lp.ti||'').slice(0,CB_TITLE)||'A topic',nm:String(lp.nm||'A nation').slice(0,80),t:Number(lp.t)||0};
  if(!m||!(m.n>0)||!S.db)return null;
  CB.lpq=CB.lpq||{};const c=CB.lpq[reg];
  const now=Date.now();if(c&&now-c.at<120e3)return c.v;
  CB.lpq[reg]={at:now,v:c?c.v:null};
  S.db.collection('cb/'+reg+'/posts').orderBy('la','desc').limit(3).get().then(qs=>{
    const p=qs.docs.map(d=>cbPost(d.id,d.data())).find(x=>x&&!x.hd);
    CB.lpq[reg]={at:Date.now(),v:p?{tid:p.id,ti:p.ti,nm:p.lr||p.nm,t:p.la}:null};if(S.view==='community')quietRender();},()=>{});
  return c?c.v:null;
}
function cbCat(name,note,rows,more){
  if(!rows.length)return '';
  return `<section class="cbx-cat" aria-label="${esc(name)}"><div class="cbx-ch"><span class="cbx-chn"><h2>${esc(name)}</h2>${note?`<span class="cbx-chs">${esc(note)}</span>`:''}</span><span class="cbx-hc" aria-hidden="true">Topics</span><span class="cbx-hc" aria-hidden="true">Posts</span><span class="cbx-hc cbx-hl" aria-hidden="true">Last post</span></div>${rows.join('')}${more||''}</section>`;
}
function cbIndex(head){
  cbVisit();
  const regs=regionsByAvail().filter(R=>!regDisabled(R.id)||(REG&&R.id===REG.id)||(CB.meta[R.id]&&CB.meta[R.id].n)),own=REG?regs.filter(R=>R.id===REG.id):[];
  const others=regs.filter(R=>(!REG||R.id!==REG.id)),busy=others.filter(R=>CB.meta[R.id]&&CB.meta[R.id].n>0||CB.allRegs),idle=others.length-busy.length;
  let cc='';try{if(typeof ccListen==='function'){ccListen();const c=CC.now,ph=c?ccPhase(c):'';cc=ph==='open'?`<span class="cbx-live">AMA open</span>`:'';}}catch(e){}
  const gen=[cbIdxRow(CB_GEN.id),cbIdxRow(CB_HLP.id),cbIdxRow(CB_SUG.id),cbIdxRow(CB_OFF.id),cbIdxRow(CB_WAC.id,{lock:true}),
    cbIdxRow(CB_CCB.id,{href:'#colloquium',act:'data-act="go" data-v="colloquium"',tagHTML:cc})];
  const ch=[cbIdxRow(CB_CH.id,{lock:true,lockAct:cbChancery()?'':' · <button type="button" class="linkish small" data-act="go" data-v="shop">See the Chancery Club</button>'})];
  const al=cbAlRow();
  const rg=own.map(R=>cbIdxRow(R.id,{mine:true,subs:true,desc:R.short||''})).concat(busy.map(R=>cbIdxRow(R.id,{subs:true,desc:R.short||''})));
  const more=idle>0||CB.allRegs?`<div class="cbx-more">${CB.allRegs?'Every region is shown.':`${idle} more ${idle===1?'region has':'regions have'} no topics yet.`} <button type="button" class="btn ghost small" data-act="cbx-allregs" aria-expanded="${!!CB.allRegs}">${CB.allRegs?'Show only those with topics':'Show them'}</button></div>`:'';
  const st=[cbStaff()?cbIdxRow(CB_STF.id):'',cbAmmOk()?cbIdxRow(CB_AMM.id):''].filter(Boolean);
  const vis=cbVisit();
  return head+`<div class="cbx-bar">${CB.form?'':cbForm()}${cbSearchBox()}</div>${cbQuick()}`+
    (CB.sq?'':(CB.form?cbForm():'')+(CB.ql?cbQuickList():`<p class="cbx-visit"><span>Your last visit: ${esc(cbClock(vis.p))}</span>${S.uid?'<button type="button" class="linkish small" data-act="cbx-readall">Mark every board read</button>':''}</p>
    <div class="cbx-idx">${cbCat('General','',gen)}${cbCat('The Chancery','Chancery Club members and Founding Supporters',ch)}${al?cbCat('Your alliance','Only its members see it',[al]):''}${cbCat('Regions',REG?'Your own region first':'',rg,more)}${st.length?cbCat('Staff','Shown only to the roles each board names',st):''}</div>${cbWho()}`));
}
/* who is online and the board in numbers, from what the game already has: no reads of their own */
function cbWho(){
  let topics=0,posts=0,today=0;const d=cbDay();
  for(const [k,m] of Object.entries(CB.meta||{})){if(!m||typeof m!=='object')continue;topics+=Number(m.n)||0;posts+=(Number(m.n)||0)+(Number(m.r)||0);if(m.dd===d)today+=Number(m.dn)||0;}
  const on=cbOnlineCount();
  return `<section class="cbx-who" aria-labelledby="cbx-who-h"><h2 id="cbx-who-h">Who is about</h2>${on?`<p>${fmt0(on)} player ${on===1?'nation was':'nations were'} active in the past 24 hours.</p>`:''}
    <p class="cbx-stats">${fmt0(topics)} topics · ${fmt0(posts)} posts · ${fmt0(today)} posted today</p></section>`;
}
/* the player nations active in the past 24 hours: the front page's figures (home/live), which the game keeps anyway */
function cbOnlineCount(){try{if(typeof hmLoad==='function')hmLoad();const c=HM.live&&HM.live.c;return c&&c.a>0?c.a:0;}catch(e){return 0;}}

/* ── a board's page ── */
function cbBoardPage(head){
  const B=CB.bd,reg=B.reg,R=REG_BY_ID[reg],name=cbBoardName(reg),col=cbBoardCol(reg),m=CB.meta[reg]||{};
  cbPgLoad();const P=CB.pg||{list:null,pins:[]};
  const cat=R?'Regions':reg===CB_CH.id?'The Chancery':reg===CB_STF.id||reg===CB_AMM.id?'Staff':cbAlBoard(reg)?'Your alliance':'General';
  const trail=`<nav class="cbx-trail" aria-label="Where you are"><a href="#community" data-act="cbx-idx">Community Board</a> › <span>${esc(cat)}</span> › <b>${esc(name)}</b>${B.tg?` › <b>${esc(CB_TAG[B.tg])}</b>`:''}</nav>`;
  const mine=!!(REG&&reg===REG.id);
  const top=`<header class="cbx-bh" id="cb-bd-top"><span class="cbx-bi tint big"${col?` style="--bc:${col}"`:''} aria-hidden="true">${CBX_I.board}</span><div><h1 class="cbx-bh-t">${esc(name)}${B.tg?` <span class="cbx-bh-k">${esc(CB_TAG[B.tg])}</span>`:''}</h1>${(R&&R.short)||CB_DESC[reg]?`<p class="cbx-bh-d">${esc((R&&R.short)||CB_DESC[reg])}</p>`:''}<p class="cbx-bh-m">${cbModLine(reg)}</p></div></header>`;
  const subs=R?`<nav class="cbx-subs" aria-label="Sub-boards"><button type="button" class="chip-btn${B.tg?'':' on'}" data-act="cbx-bd" data-reg="${reg}" data-tg="" aria-pressed="${!B.tg}">Every topic</button>${CB_SUBS.map(k=>`<button type="button" class="chip-btn${B.tg===k?' on':''}" data-act="cbx-bd" data-reg="${reg}" data-tg="${k}" aria-pressed="${B.tg===k}">${esc(CB_TAG[k])}</button>`).join('')}</nav>`:'';
  const total=B.tg||B.per?0:Number(m.n)||0,pages=total?Math.max(1,Math.ceil(total/CB_PAGE)):0;
  const pager=(w)=>`<nav class="cbx-pg" aria-label="Pages${w?' (bottom)':''}">${B.pg>1?`<button type="button" class="btn ghost small" data-act="cbx-pg" data-v="0">First</button><button type="button" class="btn ghost small" data-act="cbx-pg" data-v="-1">‹ Previous</button>`:''}<span class="cbx-pgn">Page ${B.pg}${pages?' of '+pages:''}</span>${P.more?'<button type="button" class="btn ghost small" data-act="cbx-pg" data-v="1">Next ›</button>':''}</nav>`;
  const tools=`<div class="cbx-tools">${CB.form?'':cbForm()}
    <label class="cbx-sel"><span>Sort by</span><select class="input" id="cbx-so">${CB_SORTS.map(([k,l])=>`<option value="${k}"${B.so===k?' selected':''}>${l}</option>`).join('')}</select></label>
    <label class="cbx-sel"><span>Show topics from</span><select class="input" id="cbx-per"${B.so==='rc'?' disabled':''}>${CB_PERS.map(([k,l])=>`<option value="${k}"${B.per===k?' selected':''}>${l}</option>`).join('')}</select></label>${pager(false)}</div>`;
  const pins=B.pg===1?(P.pins||[]).filter(p=>!p.hd||cbStaff()):[],ids=new Set(pins.map(p=>p.id)),rest=P.list?P.list.filter(p=>!ids.has(p.id)&&(!p.hd||cbStaff())):null;
  const body=P.err&&!P.list?`<p class="err">${esc(P.err)}</p>`:rest==null?'<p class="hint">Fetching the topics…</p>':!rest.length&&!pins.length?`<p class="hint cbx-empty">${B.tg||B.per?'No topics like that yet.':'No topics yet.'}${S.mode==='world'&&!OBS?' Be the first to start one.':''}</p>`
    :cbTable(pins.map(p=>cbRow(reg,p,{seq:1})).join('')+(pins.length&&rest.length?'<li class="cbx-sep" aria-hidden="true"></li>':'')+rest.map(p=>cbRow(reg,p,{seq:1})).join(''));
  const legend=`<p class="cbx-leg" aria-hidden="true"><span><i class="cbx-i un">${CBX_I.bub}</i>New posts</span><span><i class="cbx-i rd">${CBX_I.bub}</i>No new posts</span><span><i class="cbx-i hot">${CBX_I.bub}</i>Hot (${CB_HOT}+ replies)</span><span><i class="cbx-i stk">${CBX_I.info}</i>Announcement or sticky</span><span><i class="cbx-i lk">${CBX_I.lock}</i>Locked</span></p>`;
  const jump=`<label class="cbx-sel cbx-jump"><span>Jump to board</span><select class="input" id="cbx-jump">${cbJumpOpts(reg)}</select></label>`;
  const qm=mine?'<p class="hint cb-qm">Short hellos and notes to the whole region go in <button type="button" class="linkish small" data-act="cb-qm">Quick messages</button>, under the topics on the Region page.</p>':'';
  return head.replace('<header class="vh">','<header class="vh cbx-vh">')+trail+top+(CB.form?cbForm():'')+subs+tools+body+(rest&&rest.length>12?`<div class="cbx-tools cbx-tools-b">${pager(true)}</div>`:'')+qm+`<div class="cbx-foot">${legend}${jump}</div>`;
}
function cbModLine(reg){
  const al=cbAlBoard(reg);
  return al?'Moderated by the alliance’s leaders and Edictum staff.':'Moderated by Edictum staff.';
}
function cbJumpOpts(cur){
  const o=[['','Choose a board…']].concat([CB_GEN,CB_HLP,CB_SUG,CB_OFF].map(b=>[b.id,b.name]),cbWacOk()?[[CB_WAC.id,CB_WAC.name]]:[],cbChancery()?[[CB_CH.id,CB_CH.name]]:[],cbAlMine()?[[cbAlMine(),cbAlName(cbAlMine())]]:[],
    regionsByAvail().filter(R=>!regDisabled(R.id)||(REG&&R.id===REG.id)).map(R=>[R.id,R.name+(REG&&R.id===REG.id?' (your region)':'')]),cbStaff()?[[CB_STF.id,CB_STF.name]]:[],cbAmmOk()?[[CB_AMM.id,CB_AMM.name]]:[]);
  return o.map(([k,l])=>`<option value="${k}"${k===cur?' selected':''}>${esc(l)}</option>`).join('');
}
/* the table a page's rows go in: the heading row is for the eye; each row names its own cells for a screen reader */
function cbTable(rows,o){
  o=o||{};
  return `<div class="cbx-tb${o.lt?' lt':''}"><div class="cbx-th" aria-hidden="true"><span></span><span>Topic</span><span class="cbx-c-st">Started by</span><span class="cbx-c-lr">Last reply</span><span class="cbx-c-rc">Replies</span></div><ul class="cb-rows cbx-rows">${rows}</ul></div>`;
}

/* ── the quick links: one list across every board, fetched only when one is opened ── */
function cbQuickList(){
  const k=CB.ql,lbl={new:'New since your last visit',unread:'Unread',un:'Unanswered',today:'Active today',mine:'Your topics',fw:'Following',bm:'Bookmarks'}[k]||'';
  const close=`<button type="button" class="linkish small" data-act="cbx-ql" data-v="">Back to the boards</button>`;
  let items=null,note='';
  if(k==='fw'||k==='bm'){
    const L=k==='fw'?(CB.watch?[...CB.watch.values()].filter(w=>w.f===1&&w.ti&&cbBoardOk(w.reg)).sort((a,b)=>(b.n>0)-(a.n>0)||b.t-a.t):[]):cbBmList();
    return `<section class="cbx-qls" aria-labelledby="cbx-qls-h"><div class="cbx-qlh"><h2 class="h3" id="cbx-qls-h">${esc(lbl)}</h2>${close}</div>${L.length?`<ul class="cb-fwl-l">${L.map(w=>`<li class="${w.n>0?'unread':''}"><a href="#community/${w.reg}/${w.id}" data-act="cb-topic" data-reg="${w.reg}" data-t="${w.id}"><span class="cb-fwl-t">${w.n>0?`<span class="cb-new-n">${w.n} new</span> `:''}${esc(w.ti)}</span><span class="cb-fwl-s">${esc(cbBoardName(w.reg))} · ${esc(rel(w.t))}</span></a></li>`).join('')}</ul>`:`<p class="hint">${k==='fw'?'You follow no topics yet. Follow one from under its first post, and its replies come to your bell.':'No bookmarks yet. Bookmark a topic from its Topic tools.'}</p>`}</section>`;
  }
  cbLtLoad();const L=CB.lt,vis=cbVisit(),now=Date.now();
  if(L&&L.list){
    const ok=(x)=>{const p=x.p;if(p.hd&&!cbStaff())return false;
      if(k==='new')return p.la>vis.p&&p.a!==S.uid;if(k==='unread'){const nw=cbNews(p);return !!(nw.n||nw.fresh);}
      if(k==='un')return !(p.rc>0)&&!p.lk;if(k==='today')return now-p.la<DAY;if(k==='mine')return p.a===S.uid;return true;};
    items=cbLtItems().filter(ok);
  }
  note='The latest topics of every board you can read.';
  const body=L&&L.err&&!L.list?`<p class="err">${esc(L.err)}</p>`:items==null?'<p class="hint">Fetching the latest topics…</p>':!items.length?'<p class="hint">Nothing like that just now.</p>'
    :cbTable(items.slice(0,60).map(x=>cbRow(x.reg,x.p,{lt:1,seq:1})).join(''),{lt:1});
  return `<section class="cbx-qls" aria-labelledby="cbx-qls-h"><div class="cbx-qlh"><h2 class="h3" id="cbx-qls-h">${esc(lbl)}</h2>${close}</div><p class="hint">${note}</p>${body}</section>`;
}

/* ── prefetch: a topic the pointer rests on, read before the click ── */
let cbPreT=0;
function cbPrefetch(reg,t){
  if(!S.db||!CB_ID.test(t||'')||!cbBoardOk(reg))return;CB.pre=CB.pre||new Map();
  const c=CB.pre.get(t),now=Date.now();if(c&&now-c.at<60e3)return;
  CB.pre.set(t,{at:Date.now(),d:null});
  S.db.doc('cb/'+reg+'/posts/'+t).get().then(s=>{if(s.exists)CB.pre.set(t,{at:Date.now(),d:s.data()});},()=>{CB.pre.delete(t);});
}
document.addEventListener('pointerover',e=>{
  const a=e.target.closest&&e.target.closest('a[data-act="cb-topic"]');if(!a||S.view!=='community')return;
  clearTimeout(cbPreT);cbPreT=setTimeout(()=>cbPrefetch(a.dataset.reg,a.dataset.t),90);});
document.addEventListener('focusin',e=>{const a=e.target.closest&&e.target.closest('a[data-act="cb-topic"]');if(a&&S.view==='community')cbPrefetch(a.dataset.reg,a.dataset.t);});
/* a topic opened from a row paints from what was fetched, until its own listener answers */
cbOpenTopic=(f=>function(reg,id){const r=f.apply(this,arguments);const T=CB.topic,c=CB.pre&&CB.pre.get(id);
  if(T&&T.id===id&&!T.p&&c&&c.d){T.p=cbPost(id,c.d);}return r;})(cbOpenTopic);

/* ── alliance boards (idea 33): an alliance that built an Alliance Hall has a board for its members (al<id>) ── */
function cbAlBoard(reg){return typeof reg==='string'&&/^al[a-z]{16}$/.test(reg)&&!REG_BY_ID[reg];}
function cbAlMine(){return '';}
function cbAlOk(reg){return cbStaff()||(!!cbAlMine()&&cbAlMine()===reg);}
function cbAlName(reg){return 'Your alliance';}
function cbAlRow(){return '';}

/* ── the board's address: #community/<board> opens its page ── */
uxHashView=(f=>function(hash){
  const m=/^community\/([a-z]{2,40})$/.exec(hash||'');
  if(m&&m[1]!=='colloquium'&&(CB_NOREG.has(m[1])||REG_BY_ID[m[1]]||cbAlBoard(m[1]))){if(!CB.bd||CB.bd.reg!==m[1]||CB.topic){CB.pendBd=m[1];}return 'community';}
  if(hash==='community'){CB.pendIdx=true;}
  return f.apply(this,arguments);})(uxHashView);

document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;if(a.slice(0,4)!=='cbx-')return;
  if(a==='cbx-bd'){e.preventDefault();const reg=el.dataset.reg;if(!cbBoardOk(reg))return;
    if(S.view!=='community'){uxOpen('community',()=>{cbBdOpen(reg,{tg:el.dataset.tg||'',reset:true});},'#cb-bd-top');return;}
    CB.bdBack={y:window.scrollY};cbBdOpen(reg,{tg:el.dataset.tg||'',reset:!CB.bd||CB.bd.reg!==reg});render();window.scrollTo(0,0);return;}
  if(a==='cbx-idx'){e.preventDefault();cbBdClose();cbCloseTopic();CB.ql='';try{history.replaceState(null,'','#community');}catch(err){}render();const y=CB.bdBack&&CB.bdBack.y||0;window.scrollTo(0,y);return;}
  if(a==='cbx-pg'){cbPgTurn(Number(el.dataset.v)||0);return;}
  if(a==='cbx-ql'){const v=el.dataset.v||'';CB.ql=CB.ql===v?'':v;cbBdClose();cbCloseTopic();try{history.replaceState(null,'','#community');}catch(err){}render();return;}
  if(a==='cbx-allregs'){CB.allRegs=!CB.allRegs;render();return;}
  if(a==='cbx-readall'){cbReadEvery();return;}
});
document.addEventListener('change',e=>{
  const t=e.target,id=t&&t.id||'';if(id.slice(0,4)!=='cbx-')return;const B=CB.bd;
  if(id==='cbx-so'&&B&&CB_SORTS.some(x=>x[0]===t.value)){B.so=t.value;if(B.so==='rc')B.per=0;B.pg=1;B.at=[];CB.pgNext=null;render();return;}
  if(id==='cbx-per'&&B){const v=Number(t.value)||0;if(CB_PERS.some(x=>x[0]===v)){B.per=v;B.pg=1;B.at=[];CB.pgNext=null;render();}return;}
  if(id==='cbx-jump'&&t.value&&cbBoardOk(t.value)){cbBdOpen(t.value,{reset:true});render();window.scrollTo(0,0);return;}
});
/* leaving the board's page for another page of the game closes its listeners */
go=(f=>function(v){if(v!=='community'&&S.view==='community'){cbPgDrop();CB.pgNext=null;}return f.apply(this,arguments);})(go);
/* for the tests (test/board-redesign-e2e.mjs): the board's state */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.cbx=()=>CB;}catch(e){}

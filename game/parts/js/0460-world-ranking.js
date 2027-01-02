/* ───────── the World Ranking (3 December 2026) ─────────
   Every player nation of every region, ranked by Potentia, counted once a week as each stood at Monday 00:00 UTC.
   jobs/stats/world-rank.mjs makes it with the game itself: it reads every record as it was at that moment (Firestore's
   point-in-time reads), opens this page offline in each region with the clock set to that moment, and asks wrlBake
   (beside hmBake) for each player nation's Potentia: the same potentiaSnapshot the Census draws, from the records as
   other players read them. It writes rankWorld/meta (when, how many, and every ranked nation's hash and Potentia in
   rank order) and rankWorld/p<k>, a page of WRL_PER rows each (Potentia, name, region, flag). No uid is public: a
   player finds their own row by the hash of their id (wrlHash, the job's rankHash).
   The Census has a tile for it above the regional ranking; the page is 'ranking' (#ranking), filed under the Census in
   the menu. meta is read once, and again once a new Monday has passed (then at most every ten minutes until the new
   count is out); a page of rows when it is shown. Ties share a rank, as on the Census.
   Since 18 December 2026 the page has two tabs: Nations, and Regions (#ranking/regions), the regions by how connected
   their joint ventures make them, from meta.nets (2026-12-18-region-ranking.js). */
const WRL_PER=50,WRL_WEEK=7*DAY,WRL_SALT='edictum-world-rank|',WRL_FLAG_MAX=2500;
const WRL={tab:'nations',meta:null,metaAt:0,busy:false,err:'',fail:0,pages:{},pageBusy:{},stale:0,pg:1,meH:'',meFor:'',ids:null,idsFor:'',flash:0};
NAV_PARENT.ranking='census';
/* the Monday 00:00 UTC on or before t, and the one after it */
function wrlMonday(t){const d=new Date(t);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-((d.getUTCDay()+6)%7)*DAY;}
const wrlNext=t=>wrlMonday(t)+WRL_WEEK;
/* a nation's mark in the public ranking: the first 12 hex digits of SHA-256('edictum-world-rank|' + its id) */
async function wrlHash(id){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(WRL_SALT+id));return [...new Uint8Array(b)].slice(0,6).map(x=>x.toString(16).padStart(2,'0')).join('');}
const wrlOnline=()=>!!S.db&&S.mode!=='local';
function wrlMetaNorm(d){
  if(!d||typeof d!=='object')return null;
  const at=+d.at,n=Math.max(0,Math.floor(+d.n||0)),per=Math.max(1,Math.floor(+d.per||WRL_PER));
  if(!isFinite(at)||at<=0)return null;
  const h=Array.isArray(d.h)?d.h.map(x=>String(x||'')):[],p=Array.isArray(d.p)?d.p.map(x=>+x||0):[];
  return {at,n,per,pages:Math.max(n?1:0,Math.ceil(n/per)),h:h.length===n?h:[],p:p.length===n?p:[],pit:d.pit!==false,read:+d.read||0,regs:Math.max(0,+d.regs||0),made:+d.made||at,nets:wrgNorm(d.nets)};
}
function wrlRedraw(){if(S.view==='census'||S.view==='ranking')quietRender();}
/* the count: read once, then again only after the next Monday */
function wrlLoad(force){
  if(WRL.busy||!wrlOnline())return;
  const now=Date.now(),m=WRL.meta,wait=WRL.err?Math.min(600000,15000*2**WRL.fail):600000;
  if(!force&&(m&&m.at>=wrlMonday(now)||WRL.metaAt&&now-WRL.metaAt<wait))return;
  WRL.busy=true;
  Promise.resolve().then(()=>S.db.doc('rankWorld/meta').get()).then(s=>{
    const d=s&&s.exists?wrlMetaNorm(s.data()):null;
    if(!d||!WRL.meta||d.at!==WRL.meta.at){WRL.pages={};WRL.stale=0;}
    Object.assign(WRL,{meta:d,busy:false,metaAt:Date.now(),err:'',fail:0});
    if(WRL.meta&&WRL.pg>WRL.meta.pages)WRL.pg=Math.max(1,WRL.meta.pages);
    wrlRedraw();
  },()=>{WRL.busy=false;WRL.metaAt=Date.now();WRL.fail++;WRL.err='The World Ranking could not be loaded.';wrlRedraw();});
}
/* a page of rows; one written for a newer count than the meta read here sends for the meta again (once) */
function wrlPageLoad(k){
  const m=WRL.meta;if(!m||!wrlOnline()||WRL.pages[k]||WRL.pageBusy[k])return;
  WRL.pageBusy[k]=1;
  Promise.resolve().then(()=>S.db.doc('rankWorld/p'+k).get()).then(s=>{
    delete WRL.pageBusy[k];if(WRL.meta!==m)return;
    const d=s&&s.exists?s.data():null;
    if(!d||+d.at!==m.at||!Array.isArray(d.rows)){WRL.pages[k]={stale:1};if(!WRL.stale){WRL.stale=1;wrlLoad(true);}wrlRedraw();return;}
    WRL.pages[k]={rows:d.rows.filter(x=>x&&typeof x==='object').map(x=>({r:Math.max(1,Math.floor(+x.r||1)),nm:String(x.nm||'').slice(0,40),rg:String(x.rg||''),p:+x.p||0,f:wrlFlag(x.f)}))};
    wrlRedraw();
  },()=>{delete WRL.pageBusy[k];if(WRL.meta===m){WRL.pages[k]={err:1};wrlRedraw();}});
}
/* a row's flag: its JSON, as the job keeps it (a Firestore map could not hold every flag's lists) */
function wrlFlag(v){if(typeof v!=='string'||!v||v.length>WRL_FLAG_MAX)return null;try{const f=JSON.parse(v);return f&&typeof f==='object'&&!Array.isArray(f)?f:null;}catch(e){return null;}}
/* the player's own mark, worked out once for their id */
function wrlMine(){
  const id=!OBS&&S.nation&&S.uid?S.uid:'';
  if(!id){WRL.meH='';WRL.meFor='';return;}
  if(WRL.meFor===id)return;WRL.meFor=id;WRL.meH='';
  try{wrlHash(id).then(h=>{if(WRL.meFor===id){WRL.meH=h;wrlRedraw();}},()=>{});}catch(e){}
}
/* the region's own nations by their marks, so their rows open their pages */
function wrlRegIds(){
  const m=WRL.meta;if(!m||!crypto.subtle)return;
  const ids=allNations().filter(x=>!x.npc&&!x.me).map(x=>x.id),key=REG.id+'|'+m.at+'|'+ids.length;
  if(WRL.idsFor===key)return;WRL.idsFor=key;
  Promise.all(ids.map(id=>wrlHash(id).then(h=>[h,id]))).then(pairs=>{if(WRL.idsFor===key){WRL.ids=new Map(pairs);wrlRedraw();}},()=>{});
}
/* where a nation stands: ties share the rank of the first of them */
function wrlRankAt(m,i){let j=i;while(j>0&&m.p[j-1]===m.p[i])j--;return j+1;}
function wrlMyPos(){
  const m=WRL.meta;if(!m||!WRL.meH||!m.h.length)return null;
  const i=m.h.indexOf(WRL.meH);if(i<0)return null;
  return {i,rank:wrlRankAt(m,i),p:m.p[i],page:Math.floor(i/m.per)+1};
}
function wrlWhen(t){try{const d=new Date(t),o={timeZone:'UTC'};return d.toLocaleDateString('en-GB',{...o,weekday:'long'})+' '+d.toLocaleDateString('en-GB',{...o,day:'numeric',month:'long',year:'numeric'})+', '+d.toLocaleTimeString('en-GB',{...o,hour:'2-digit',minute:'2-digit',hourCycle:'h23'})+' UTC';}catch(e){return fmtDate(t);}}
/* the same moment by the player's own clock, when that is another day or hour */
function wrlLocal(t){try{const d=new Date(t);if(!d.getTimezoneOffset())return '';return d.toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' your time';}catch(e){return '';}}
function wrlSpan(ms){const a=Math.abs(ms),m=Math.round(a/60000),h=Math.round(a/3600000),d=Math.round(a/DAY);
  return m<1?'a moment':m<60?m+(m===1?' minute':' minutes'):h<36?h+(h===1?' hour':' hours'):d+(d===1?' day':' days');}
const WRL_GLOBE='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.6 5.3 3.6 8.5s-1.2 6-3.6 8.5c-2.4-2.5-3.6-5.3-3.6-8.5S9.6 3.5 12 3.5Z"/><path d="M5.2 7.5h13.6M5.2 16.5h13.6"/></svg>';
/* the Census's square button, above the regional ranking: the player's world rank once it is known */
function wrlTile(now){
  wrlLoad();wrlMine();
  const m=WRL.meta,pos=wrlMyPos();
  const sub=pos?`Your nation: <b>#${pos.rank}</b> of ${fmt0(m.n)}`:m&&m.n?`${fmt0(m.n)} ${m.n===1?'nation':'nations'} ranked by Potentia`:'Every player nation, ranked by Potentia';
  return `<button type="button" class="wrl-tile" id="wrl-tile" data-act="go" data-v="ranking"><span class="wrl-tile-ic">${WRL_GLOBE}</span><span class="wrl-tile-b"><span class="wrl-tile-t">World Ranking</span><span class="wrl-tile-s">${sub}</span><span class="wrl-tile-u">Updated Mondays, 00:00 UTC</span></span><span class="wrl-tile-go" aria-hidden="true">›</span></button>`;
}
/* the pages to offer: the first, the last, and two either side of this one */
function wrlPagerNums(pg,pages){const s=new Set([1,pages]);for(let k=pg-2;k<=pg+2;k++)if(k>=1&&k<=pages)s.add(k);const a=[...s].sort((x,y)=>x-y),out=[];a.forEach((k,i)=>{if(i&&k-a[i-1]>1)out.push(0);out.push(k);});return out;}
function wrlPager(pg,pages,pos){
  if(pages<2)return '';
  const b=(k,l,lab,dis)=>`<button type="button" class="wrl-pg" data-act="wrl-page" data-v="${k}"${dis?' disabled':''}${lab?` aria-label="${lab}"`:''}>${l}</button>`;
  return `<nav class="wrl-pager" aria-label="Pages of the World Ranking">${b(pg-1,'‹ Previous','Previous page',pg<=1)}${wrlPagerNums(pg,pages).map(k=>k?`<button type="button" class="wrl-pg${k===pg?' on':''}${pos&&pos.page===k?' mine':''}" data-act="wrl-page" data-v="${k}" aria-label="Page ${k}${pos&&pos.page===k?', your nation':''}"${k===pg?' aria-current="page"':''}>${k}</button>`:'<span class="wrl-gap" aria-hidden="true">…</span>').join('')}${b(pg+1,'Next ›','Next page',pg>=pages)}</nav>`;
}
function wrlView(now){
  wrlLoad();wrlMine();
  const m=WRL.meta,mine=!OBS&&!!S.nation;
  const regions=WRL.tab==='regions',head=`<header class="vh"><p class="eyebrow">Office of Statistics</p><h1>World Ranking</h1><p>${regions?WRG_LEDE:'Every player nation in every region, ranked by Potentia: the combined level the Census shows for military, economy, knowledge, society, influence and scale. Counted once a week, as each nation stood at Monday 00:00 UTC.'}</p></header>
  <p class="wrl-back"><button type="button" class="linkish small" data-act="go" data-v="census">← Back to the Census</button></p>${wrgTabs()}`;
  if(!m){
    if(!wrlOnline())return head+`<div class="empty"><p class="empty-h">Only in the online game</p><p>The World Ranking is counted on the server from every region. Connect to a region to see it.</p></div>`;
    if(WRL.busy||!WRL.metaAt)return head+`<p class="hint wrl-wait" role="status">Loading the World Ranking…</p>`;
    if(WRL.err)return head+`<div class="empty"><p class="empty-h">${esc(WRL.err)}</p><p><button type="button" class="btn sm" data-act="wrl-retry">Try again</button></p></div>`;
    return head+`<div class="empty"><p class="empty-h">The first count is on its way</p><p>The World Ranking is counted every Monday at 00:00 UTC. The next count: ${esc(wrlWhen(wrlNext(now)))}.</p></div>`;
  }
  const pages=m.pages,pg=WRL.pg=clamp(WRL.pg,1,Math.max(1,pages)),pos=wrlMyPos(),due=m.at+WRL_WEEK,late=now>=due;
  if(!regions){wrlPageLoad(pg);wrlRegIds();}
  const loc=wrlLocal(m.at),locN=wrlLocal(late?wrlNext(now):due);
  const when=`<dl class="wrl-when">
    <div><dt>Last update</dt><dd>${esc(wrlWhen(m.at))}<span class="hint">${esc(wrlSpan(now-m.at))} ago${loc?' · '+esc(loc):''}${!m.pit&&m.read?` · from the records as they stood ${esc(new Date(m.read).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'UTC'}))} UTC`:''}</span></dd></div>
    <div><dt>Next update</dt><dd>${late?`${esc(wrlWhen(wrlMonday(now)))}<span class="hint">Being counted now: it appears here within the day</span>`:`${esc(wrlWhen(due))}<span class="hint">in ${esc(wrlSpan(due-now))}${locN?' · '+esc(locN):''}</span>`}</dd></div>
    ${regions?wrgCount(m):`<div><dt>Nations ranked</dt><dd>${fmt0(m.n)}<span class="hint">${m.regs?`from ${m.regs} ${m.regs===1?'region':'regions'}`:'player nations only'}</span></dd></div>`}</dl>`;
  if(regions)return head+wrgView(m,when,late?wrlMonday(now):due,mine);
  let say='';
  if(mine){
    if(pos)say=`Your nation, <b>${esc(S.nation.name)}</b>, is <b>#${pos.rank}</b> of ${fmt0(m.n)} with Potentia ${fmt0(pos.p)}${pos.rank<=Math.max(1,Math.ceil(m.n*0.1))?', in the top tenth of the world':''}.`;
    else if(!WRL.meH)say='Finding your nation…';
    else if((+S.nation.founded||0)>m.at)say=`${esc(S.nation.name)} was founded after this count. It joins the ranking on ${esc(wrlWhen(late?wrlMonday(now):due))}.`;
    else say=`${esc(S.nation.name)} is not in this week’s ranking. A nation that had fallen dormant, or was hidden by a moderator, at the count is left out.`;
  }
  const bar=`<div class="wrl-bar">${when}${mine?`<div class="wrl-mine"><p class="wrl-mine-t" id="wrl-mine-t">${say}</p><button type="button" class="btn sm" data-act="wrl-me"${pos?'':' disabled'} aria-describedby="wrl-mine-t">See my rank</button></div>`:''}</div>`;
  const P=WRL.pages[pg];
  let list;
  if(!P||WRL.pageBusy[pg])list=`<p class="hint wrl-wait" role="status">Loading page ${pg}…</p>`;
  else if(P.err||P.stale)list=`<div class="empty"><p class="empty-h">${P.stale?'This page is being updated':'This page could not be loaded'}</p><p>${P.stale?'A new count is being written. Try again in a minute.':''}</p><p><button type="button" class="btn sm" data-act="wrl-retry">Try again</button></p></div>`;
  else{
    const base=(pg-1)*m.per,rows=P.rows.map((x,j)=>{
      const i=base+j,me=!!pos&&pos.i===i,R=REG_BY_ID[x.rg],id=WRL.ids&&x.rg===REG.id?WRL.ids.get(m.h[i]):'';
      const nm=me?`<b>${esc(x.nm)}</b> <span class="wrl-you">You</span>`:id?`<button type="button" class="linkish" data-act="visit" data-id="${esc(id)}">${esc(x.nm)}</button>`:esc(x.nm);
      return `<li class="wrl-row${me?' me':''}${me&&WRL.flash>Date.now()?' flash':''}" data-r="${x.r}"${me?' id="wrl-me" tabindex="-1"':''}><span class="wrl-r">#${x.r}</span><span class="mflag">${x.f?flagSVG(x.f,'Flag of '+x.nm):'<i class="wrl-noflag" aria-hidden="true"></i>'}</span><span class="wrl-n">${nm}</span><span class="wrl-g">${esc(R?R.name:x.rg)}${x.rg===REG.id?' <span class="wrl-here">your region</span>':''}</span><span class="wrl-p">${fmt0(x.p)}</span></li>`;}).join('');
    list=`<div class="wrl-table"><div class="wrl-hd" aria-hidden="true"><span>Rank</span><span></span><span>Nation</span><span>Region</span><span>Potentia</span></div><ol class="wrl-list" start="${base+1}" aria-label="World Ranking, page ${pg} of ${pages}">${rows}</ol></div>
    <p class="hint wrl-range">Nations ${fmt0(base+1)}–${fmt0(base+P.rows.length)} of ${fmt0(m.n)}. Page ${pg} of ${pages}.</p>`;
  }
  return head+bar+wrlPager(pg,pages,pos)+list+wrlPager(pg,pages,pos)+`<p class="hint wrl-foot">Only player nations are ranked; the computer’s nations are left out. Each nation’s Potentia is worked out as the other players of its region see it on the Census, from its record at the count. Ties share a rank.</p>`;
}
/* "See my rank": the page with the player's nation, scrolled to it */
function wrlGoMine(){
  const pos=wrlMyPos();if(!pos)return;
  WRL.pg=pos.page;WRL.flash=Date.now()+1800;render();
  const go=()=>{const r=document.getElementById('wrl-me');if(!r)return false;r.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});try{r.focus({preventScroll:true});}catch(e){}return true;};
  if(!go()){let k=0;const t=setInterval(()=>{if(go()||++k>40)clearInterval(t);},100);}
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='wrl-page'){if(el.disabled)return;const m=WRL.meta,k=+el.dataset.v||1;if(!m)return;WRL.pg=clamp(k,1,Math.max(1,m.pages));render();
    const h=document.querySelector('.wrl-table')||document.querySelector('.wrl-wait');if(h&&h.getBoundingClientRect().top<0)h.scrollIntoView({block:'start'});
    const b=document.querySelector(`.wrl-pager [data-act="wrl-page"][data-v="${WRL.pg}"]`);if(b)try{b.focus({preventScroll:true});}catch(x){}return;}
  if(a==='wrl-me'){wrlGoMine();return;}
  if(a==='wrl-retry'){WRL.err='';WRL.fail=0;WRL.metaAt=0;WRL.stale=0;if(WRL.meta)delete WRL.pages[WRL.pg];wrlLoad(true);render();return;}
});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.wrl={WRL,WRL_PER,wrlMonday,wrlNext,wrlHash,wrlMetaNorm,wrlRankAt,wrlMyPos,wrlPagerNums,wrlWhen,wrlView,wrlTile,wrlLoad};}catch(e){}
function nationLink(id,name,me){
  return me?`<button class="linkish" data-act="go" data-v="nation">${esc(name)}</button>`:`<button class="linkish" data-act="visit" data-id="${esc(id)}">${esc(name)}</button>`;
}
/* the region's nation table, sorted by the column the player chose (population, largest first, by default) */
function regSorted(all,now){
  const k=S.regSort||'pop',d=S.regDir||-1,area=x=>areaOf(x.id)||0;
  const key={name:x=>x.n.name.toLowerCase(),cat:x=>classify(x.n.s),al:x=>allianceOf(x.id)?allianceName(x.id).toLowerCase():'\uffff',pop:x=>popNow(x.n,now),area}[k]||(x=>popNow(x.n,now));
  return all.slice().sort((a,b)=>{const p=key(a),q=key(b);return (p<q?-1:p>q?1:0)*d||popNow(b.n,now)-popNow(a.n,now);});
}
const regTh=(k,l,cls)=>{const on=(S.regSort||'pop')===k,d=S.regDir||-1;return `<th class="${cls}" aria-sort="${on?(d>0?'ascending':'descending'):'none'}"><button type="button" class="cu-th" data-act="reg-sort" data-k="${k}">${l}${on?(d>0?' ▲':' ▼'):''}</button></th>`;};
/* ───────── the Region page ─────────
   Five tabs, as on Government: every pane is drawn and .rgn[data-tab] shows one, so switching a tab redraws nothing
   and the page stays where the reader had it (the wiring is at the end of the script). Overview gathers the region at
   a glance: the Assembly, the Great Statue, the census leaders, its wars and its newest nations, with a welcome letter
   for each. Nations is the table, found by name, narrowed by a filter, shown RGN_PAGE rows at a time, each row
   opening a quick look. Happenings is as before. Board is the message board, with replies (one level deep) and
   reactions, kept by the server (functions/board.js). Alliances ranks the player alliances and says which take
   members. RGN keeps the reader's choices: the tab, the search, the filter, how many rows, the open quick look, the
   message being answered and the reactions on their way to the server. */
const RGN_TABS=[['overview','Overview'],['nations','Nations'],['happenings','Happenings'],['board','Board'],['alliances','Alliances'],['invite','Invite']];
const RGN={tab:'overview',q:'',f:'all',n:50,peek:'',re:'',reDraft:'',rx:{},rxBusy:'',pick:''};
const RGN_PAGE=50,RGN_NEW=7*DAY,RGN_NEW_SHOW=6;
const RGN_F=[['all','All'],['players','Players'],['computer','Computer'],['online','Online now'],['ally','My alliance'],['war','At war with you'],['new','New this week'],['op-trd','Open to trade'],['op-al','Open to alliances'],['op-dm','Open to letters']];
const RGN_REL={ally:'Your ally',war:'At war with you',truce:'A truce holds',warm:'Warm relations',cool:'Cool relations',neutral:'Neutral'};
/* the reactions a board message can have (functions/board.js RMB_REACT, the same four as on development news) */
const RMB_RX=[['up','👍','Like'],['heart','❤️','Love'],['party','🎉','Celebrate'],['think','🤔','Hmm']];
/* where a jump lands, for targets drawn before the page is (the address, the tutorial, links from other pages) */
const RGN_ID_TAB={'rmb-form':'board','rmb-text':'board','rgn-q':'nations','al-rank':'alliances'};
function rgnTabOfSel(sel){
  const s=String(sel||'').trim().split(/[\s>]/)[0].replace(/^[#.]/,'');
  const m=/^rgn-p-(\w+)$/.exec(s)||/^rgn-tab-(\w+)$/.exec(s);
  return m&&RGN_TABS.some(t=>t[0]===m[1])?m[1]:RGN_ID_TAB[s]||null;
}
const rgnIsNew=(x,now)=>!x.npc&&!!x.n&&(x.n.founded||0)>now-RGN_NEW;
/* ── who is online: a green dot on the flag of each nation whose player was in the game in the last 15 minutes ──
   The server tells it from the game tabs' save reports (functions/presence.js, civic op online), never from the
   nations' saves, so a player reading the page counts as much as one taking edicts. ONL.u: player id -> when last
   seen, by this browser's clock. The Region page asks when it is drawn, at most every ONL_EVERY, and only while the
   tab is in view; a failure waits longer each time. A player who switched it off in Settings (dmx.on 0) is left out
   by the server, and their own row shows no dot either. Computer nations are never online. */
const ONL_WIN=15*60000,ONL_EVERY=120000;
const ONL={reg:'',at:0,u:{},busy:false,fails:0,retry:0};
const onlMine=()=>!!S.nation&&!OBS&&S.mode==='world'&&dmx(S.nation).on!==0;
function onlSeen(x,now){
  if(!x||x.npc)return 0;
  if(x.me)return onlMine()?now:0;
  if(ONL.reg!==REG.id)return 0;
  const t=ONL.u[x.id];return t&&now-t<ONL_WIN?t:0;
}
/* the words for it: 'Online now' within two minutes, then how long ago */
function onlWords(t,now){const m=Math.round((now-t)/60000);return m<2?'Online now':`Online, seen ${m} minutes ago`;}
const onlDot=(x,now)=>{const t=onlSeen(x,now);if(!t)return '';const w=onlWords(t,now);return `<i class="rgn-on" role="img" aria-label="${w}" title="${w}"></i>`;};
async function onlRefresh(force){
  const now=Date.now();
  if(ONL.busy||S.mode!=='world'||!S.uid||document.visibilityState!=='visible'||now<ONL.retry)return;
  if(!force&&ONL.reg===REG.id&&now-ONL.at<ONL_EVERY)return;
  ONL.busy=true;const reg=REG.id;
  try{
    const api=await window.claude.use('civic');if(!api||typeof api.request!=='function')throw new Error('offline');
    const r=await api.request({op:'online',reg}),d=r&&r.u?r:r&&r.data;
    if(!d||!d.u||typeof d.u!=='object'||reg!==REG.id)throw new Error('no answer');
    const at=Date.now(),u={};for(const [id,s] of Object.entries(d.u))if(typeof s==='number'&&isFinite(s)&&s>=0)u[id]=at-s*1000;
    const was=ONL.reg===reg?Object.keys(ONL.u).sort().join():'',is=Object.keys(u).sort().join();
    Object.assign(ONL,{reg,at,u,fails:0,retry:0});
    if(S.view==='region'&&(was!==is||RGN.peek&&u[RGN.peek]))render();
  }catch(e){ONL.fails++;ONL.retry=Date.now()+Math.min(600000,15000*2**ONL.fails);}
  finally{ONL.busy=false;}
}
setInterval(()=>{if(S.view==='region')onlRefresh();},30000);
function rgnFilters(){
  const me=!OBS&&!!S.nation;
  return RGN_F.filter(([k])=>k==='ally'?me&&(alMineAll().length>0||!!allianceOf(myId())):k==='war'?me:true);
}
function rgnMatch(k,x,now){
  if(k==='players')return !x.npc;
  if(k==='computer')return !!x.npc;
  if(k==='ally')return !OBS&&!!S.nation&&(sameAlliance(myId(),x.id)||alSame(myId(),x.id));
  if(k==='war')return !OBS&&!!S.nation&&!x.me&&warWith(x.id).war;
  if(k==='new')return rgnIsNew(x,now);
  if(k==='online')return !!onlSeen(x,now);
  /* what a player says they are open to (pen pals count as letters) */
  if(k==='op-trd'||k==='op-al')return opOf(x.n).includes(k.slice(3));
  if(k==='op-dm'){const p=opOf(x.n);return p.includes('dm')||p.includes('pen');}
  return true;
}
/* the rows the search and the filter leave, in the table's order */
function rgnRows(all,now){
  const q=RGN.q.trim().toLowerCase(),f=rgnFilters().some(o=>o[0]===RGN.f)?RGN.f:'all';
  return regSorted(all,now).filter(x=>rgnMatch(f,x,now)&&(!q||x.n.name.toLowerCase().includes(q)||!!allianceOf(x.id)&&allianceName(x.id).toLowerCase().includes(q)));
}
/* the quick look under a row: what the nation is, how it stands with you, and what you can do from here */
function rgnPeekHTML(x,now){
  const n=x.n,A=allianceOf(x.id),acts=[],facts=[];
  {const t=onlSeen(x,now);if(t)facts.push(['Status',`<span class="rgn-on-t">${onlWords(t,now)}</span>`]);}
  facts.push(['Population',fmtPop(popNow(n,now))],['Land',areaOf(x.id)?areaOf(x.id).toLocaleString('en-US')+' km²':'Not yet settled']);
  if(n.capital)facts.push([capsN(n)>1?'Capitals':'Capital',esc(capsOf(n))]);
  facts.push(['Leader',esc(n.leader||'Leader')+(n.ruler?' '+esc(n.ruler):'')]);
  facts.push(['Alliance',A?(A.srv?`<button type="button" class="linkish" data-act="al-page" data-id="${esc(A.id)}">${esc(A.name)}</button>`:esc(A.name)):'None']);
  if(!x.npc&&n.founded)facts.push(['Founded',esc(fmtDate(n.founded))]);
  if(!x.me&&!OBS&&S.nation){let c='neutral';try{c=alDipCat(x);}catch(e){}facts.push(['With you',RGN_REL[c]||'Neutral']);}
  let L=null;if(!x.npc){try{L=asmNationLine(x,now);facts.push(['Assembly',L.line]);}catch(e){L=null;}}
  acts.push(x.me?`<button type="button" class="btn sm" data-act="go" data-v="nation">Open your nation</button>`:`<button type="button" class="btn sm" data-act="visit" data-id="${esc(x.id)}">Visit ${esc(n.name)}</button>`);
  acts.push(`<button type="button" class="btn ghost sm" data-act="map-open" data-id="${esc(x.id)}">Show on the map</button>`);
  if(!x.me&&!OBS&&S.nation){
    if(S.mode==='world')acts.push(`<button type="button" class="btn ghost sm" data-act="dm-open" data-id="${esc(x.id)}">Send a letter</button>`);
    acts.push(`<button type="button" class="btn ghost sm" data-act="trade-go" data-id="${esc(x.id)}">Propose a trade</button>`);
    if(S.mode==='world'){try{const T=territory();if(jvPartners(T).some(y=>y.id===x.id))acts.push(`<button type="button" class="btn ghost sm" data-act="jv-go" data-id="${esc(x.id)}">Propose a joint venture</button>`);}catch(e){}}
    if(L){try{const a=asmA(S.nation),on=!!(a&&a.e&&a.e.some(e=>e.i===x.id&&!e.w));
      if(asmMemberAt(S.nation,now)&&L.mem&&!L.gu)acts.push(on?`<button type="button" class="btn sm" data-act="asm-unend" data-id="${esc(x.id)}" aria-pressed="true">Endorsed · withdraw</button>`:`<button type="button" class="btn ghost sm" data-act="asm-end" data-id="${esc(x.id)}" aria-pressed="false">Endorse for Delegate</button>`);}catch(e){}}
  }
  return `<div class="rgn-pk" role="region" aria-label="Quick look at ${esc(n.name)}">
    <div class="rgn-pk-flag">${flagSVG(n.flag,'Flag of '+n.name)}</div>
    <div class="rgn-pk-t"><p class="rgn-pk-n">${esc(fullName(n))}</p>${n.motto?`<p class="rgn-pk-m">“${esc(n.motto)}”</p>`:''}<p class="hint">${esc(classify(n.s))}${x.npc?' · run by the computer':''}</p>
      <dl class="rgn-pk-f">${facts.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <div class="row rgn-pk-a">${acts.join('')}</div></div></div>`;
}
/* the table, the count above it and the button below: redrawn on their own while the reader types a search */
function rgnListHTML(all,now){
  const rows=rgnRows(all,now),shown=rows.slice(0,RGN.n),narrowed=!!RGN.q.trim()||RGN.f!=='all';
  const count=narrowed?`${fmt0(rows.length)} of ${fmt0(all.length)} ${all.length===1?'nation':'nations'}`:`${fmt0(all.length)} ${all.length===1?'nation':'nations'}`;
  const body=shown.map(x=>{const open=RGN.peek===x.id,pid='rgn-pk-'+x.id;
    return `<tr class="rgn-row${x.me?' me':''}${open?' open':''}" data-id="${esc(x.id)}"><td><div class="nm"><button type="button" class="rgn-pk-b" id="rgn-pkb-${esc(x.id)}" data-act="rgn-peek" data-id="${esc(x.id)}" aria-expanded="${open}"${open?` aria-controls="${esc(pid)}"`:''} aria-label="Quick look at ${esc(x.n.name)}"><span aria-hidden="true">›</span></button><span class="nm-main"><span class="rgn-fl"><span class="mflag">${flagSVG(x.n.flag,'Flag of '+x.n.name)}</span>${onlDot(x,now)}</span>${nationLink(x.id,x.n.name,x.me)}</span>${czEpiRow(x.n)}${x.me?'<span class="chip you">You</span>':x.npc?'<span class="chip">Computer</span>':''}${rgnIsNew(x,now)&&!x.me?'<span class="chip ok">New</span>':''}${!x.me&&S.nation&&warWith(x.id).war?'<span class="chip war">At war with you</span>':''}</div></td><td class="c-cat">${fpRowGlyph(x)}${esc(classify(x.n.s))}</td><td class="c-cat">${esc(allianceOf(x.id)?allianceName(x.id):'—')}</td><td class="c-pop">${fmtPop(popNow(x.n,now))}</td><td class="c-pop">${areaOf(x.id)?areaOf(x.id).toLocaleString('en-US')+' km²':'Not yet settled'}</td></tr>${open?`<tr class="rgn-pk-row" id="${esc(pid)}"><td colspan="5">${rgnPeekHTML(x,now)}</td></tr>`:''}`;}).join('');
  return `<p class="hint rgn-count" id="rgn-count" aria-live="polite">${count}${shown.length<rows.length?` · showing the first ${fmt0(shown.length)}`:''}</p>
  ${rows.length?`<div class="tbl-wrap"><table class="tbl rgn-tbl"><thead><tr>${regTh('name','Nation','')}${regTh('cat','Category','c-cat')}${regTh('al','Alliance','c-al')}${regTh('pop','Population','c-pop')}${regTh('area','Land area','c-pop')}</tr></thead><tbody>${body}</tbody></table></div>
  ${shown.length<rows.length?`<p class="more-row"><button type="button" class="btn ghost small" data-act="rgn-more">Show ${fmt0(Math.min(RGN_PAGE,rows.length-shown.length))} more</button></p>`:''}`:`<div class="empty"><p>No nation matches${RGN.q.trim()?` “${esc(RGN.q.trim())}”`:''}${RGN.f!=='all'?' in this list':''}.</p><button type="button" class="linkish small" data-act="rgn-clear">Show every nation</button></div>`}`;
}
function rgnNations(all,now){
  onlRefresh();
  const fs=rgnFilters(),f=fs.some(o=>o[0]===RGN.f)?RGN.f:'all';RGN.f=f;
  const cnt=k=>all.filter(x=>rgnMatch(k,x,now)).length;
  return `<div class="rgn-tools"><div class="rgn-q"><label class="sr" for="rgn-q">Find a nation</label><input class="input" type="search" id="rgn-q" placeholder="Find a nation or an alliance…" value="${esc(RGN.q)}" autocomplete="off" spellcheck="false"></div>
    <div class="rgn-chips" role="group" aria-label="Show">${fs.map(([k,l])=>{const c=k==='all'?all.length:cnt(k);if(!c&&k!==f&&(k==='war'||k==='new'||k==='online'||k.startsWith('op-')))return '';return `<button type="button" class="chip-btn${k===f?' on':''}" data-act="rgn-filter" data-v="${k}" aria-pressed="${k===f}">${l} <span class="rgn-chip-n">${fmt0(c)}</span></button>`;}).join('')}</div></div>
    <div id="rgn-list">${rgnListHTML(all,now)}</div>
    <p class="hint">Open a row’s quick look with the arrow beside its flag, or by selecting the row.</p>`;
}
/* ── the overview's cards ── */
function rgnStatueCard(){
  let W;try{W=wndState();}catch(e){return '';}
  const fin=W.done>=WND_N,pct=Math.max(0,Math.min(100,Math.round((W.done+(fin?0:W.frac))/WND_N*100))),ph=fin?null:WND_PH[W.done];
  const link=!OBS&&!!S.nation&&pgAvailable(S.nation,'wonder');
  return `<section class="rgn-card" aria-labelledby="rgn-st-h"><p class="eyebrow">Region wonder</p><h2 class="h3" id="rgn-st-h">${esc(wndName())}</h2>
    <p>${fin?'Finished, and unveiled.':`Phase ${W.done+1} of ${WND_N}: ${esc(ph[0].replace(/^The /,'the '))}.`}</p>
    <div class="rgn-bar" role="progressbar" aria-label="How far the statue has risen" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
    <p class="hint">${pct}% built${W.who.length?` · ${W.who.length} ${W.who.length===1?'nation has':'nations have'} given towards it`:' · no nation has given towards it yet'}.</p>
    ${link?`<button type="button" class="linkish small" data-act="go" data-v="wonder">${fin?'See the Great Statue':'Give towards it'}</button>`:''}</section>`;
}
function rgnLeadersCard(all,now){
  const K=[['pop','Most people'],['area','Most land'],['dev','Most buildings'],['army','Strongest army']];
  /* the strongest army among those the reader may see, as on the Census (a classified one: armyHid, bug VIT-P7R4W) */
  const rows=K.map(([k,l])=>{const top=all.filter(x=>cenHas(k,x)&&!(k==='army'&&armyHid(x,now))).reduce((b,x)=>!b||statVal(k,x,now)>statVal(k,b,now)?x:b,null);if(!top||!(statVal(k,top,now)>0))return '';
    return `<li><span class="rgn-ld-l">${l}</span><span class="rgn-ld-n"><span class="mflag">${flagSVG(top.n.flag,'Flag of '+top.n.name)}</span>${nationLink(top.id,top.n.name,top.me)}${top.me?' <span class="chip you">You</span>':''}</span><span class="rgn-ld-v">${statFmt(k,top,now)}</span></li>`;}).join('');
  if(!rows)return '';
  return `<section class="rgn-card" aria-labelledby="rgn-ld-h"><p class="eyebrow">Census</p><h2 class="h3" id="rgn-ld-h">Leading the region</h2><ul class="rgn-ld">${rows}</ul>
    <button type="button" class="linkish small" data-act="go" data-v="census">Every ranking in the Census</button></section>`;
}
/* the wars being fought in the region now, newest first: one line for each pair, the side that declared it first */
function rgnWars(all){
  const ids=new Set(all.map(x=>x.id)),seen=new Set(),out=[];
  for(const x of all){if(x.npc||!x.n.wars||typeof x.n.wars!=='object')continue;
    for(const b of Object.keys(x.n.wars)){if(b===x.id||!ids.has(b))continue;const k=x.id<b?x.id+'|'+b:b+'|'+x.id;if(seen.has(k))continue;seen.add(k);
      let d=null;try{d=pairWar(x.id,b);}catch(e){}if(!d||!d.war)continue;const ag=d.agg===b?b:x.id;out.push({a:ag,b:ag===x.id?b:x.id,t:d.since||0});}}
  return out.sort((p,q)=>q.t-p.t);
}
function rgnWarsCard(all){
  const W=rgnWars(all),link=id=>{const y=findNation(id);return y?nationLink(y.id,y.n.name,y.me):'a former nation';};
  return `<section class="rgn-card" aria-labelledby="rgn-war-h"><p class="eyebrow">War office</p><h2 class="h3" id="rgn-war-h">${W.length?(W.length===1?'One war':W.length+' wars')+' in the region':`${esc(REGION)} is at peace`}</h2>
    ${W.length?`<ul class="rgn-wars">${W.slice(0,5).map(w=>`<li>${link(w.a)} <span class="rgn-vs">against</span> ${link(w.b)}${w.t?` <span class="hint">since ${rel(w.t)}</span>`:''}</li>`).join('')}</ul>${W.length>5?`<p class="hint">And ${W.length-5} more.</p>`:''}`:'<p class="muted">No nation of the region is fighting another.</p>'}
    ${!OBS&&S.nation?'<button type="button" class="linkish small" data-act="dp-tab" data-v="relations">Your relations on the Diplomacy page</button>':''}</section>`;
}
/* the player nations founded this week, newest first, with a welcome letter for each (once one has gone, it says so) */
function rgnNewcomersCard(all,now){
  const L=all.filter(x=>!x.me&&rgnIsNew(x,now)).sort((a,b)=>(b.n.founded||0)-(a.n.founded||0)),can=S.mode==='world'&&!!S.nation&&!OBS;
  let th=null;if(can&&L.length){try{th=dmThreads(now);}catch(e){th=null;}}
  const rows=L.slice(0,RGN_NEW_SHOW).map(x=>{const sent=!!th&&(th.get(x.id)||[]).some(m=>m.mine);
    /* the welcome basket (neighbours): how full it is, and a parcel from a nation that may add one */
    let wlbN=0,wlbOk=false;if(can)try{wlbN=wlbFor(x.id,now).length;wlbOk=!wlbWhy(x.id,now);}catch(e){}
    const pick=wlbOk&&WLB_P.in==='rgn'&&WLB_P.to===x.id;
    return `<li><span class="mflag">${flagSVG(x.n.flag,'Flag of '+x.n.name)}</span><span class="rgn-nw-n">${nationLink(x.id,x.n.name,false)}<span class="hint">Founded ${rel(x.n.founded)}${wlbN?` · basket ${wlbN} of ${WLB_MAX}`:''}</span></span>${can?(sent?'<span class="chip ok">Letter sent</span>':`<button type="button" class="btn ghost sm" data-act="rgn-welcome" data-id="${esc(x.id)}">Send a welcome</button>`):''}${wlbOk&&!pick?`<button type="button" class="btn ghost sm" data-act="wlb-open" data-id="${esc(x.id)}">Add to the basket</button>`:''}</li>${pick?`<li class="rgn-wlbp">${wlbPicker(x.id,x.n.name,'rgn')}</li>`:''}`;}).join('');
  let mineCard='';try{mineCard=wlbMineCard(now);}catch(e){}
  return `${mineCard}<section class="rgn-card rgn-new" aria-labelledby="rgn-nw-h"><p class="eyebrow">Newcomers</p><h2 class="h3" id="rgn-nw-h">New this week</h2>
    ${rows?`<ul class="rgn-nw">${rows}</ul>${L.length>RGN_NEW_SHOW?`<button type="button" class="linkish small" data-act="rgn-filter" data-v="new">All ${L.length} new nations</button>`:''}${can?'<p class="hint">A letter from a neighbour, or a parcel in their welcome basket, helps a new player find their feet.</p>':''}`:`<p class="muted">No new nation has joined ${esc(REGION)} this week.</p>`}</section>`;
}
function rgnOverview(all,now){
  return `${asmRegionBox(now)}<div class="rgn-cards">${wkRegionCard(all,now)}${rgnNewcomersCard(all,now)}${rgnInviteCard()}${typeof famCard==='function'?famCard(now,'rgn'):''}${rgnStatueCard()}${rgnLeadersCard(all,now)}${rgnWarsCard(all)}</div>`;
}
/* ── the message board: messages newest first by their latest reply, each with its replies under it ── */
function rmbAll(){const out=[];for(const aid of Object.keys(S.rmb||{}))for(const p of S.rmb[aid].posts)out.push({aid,p});return out;}
function rmbReacts(p){
  const rv=p.rv&&typeof p.rv==='object'?p.rv:{},me=S.uid,pend=RGN.rx[p.id],can=S.mode==='world'&&!!S.nation&&!OBS;
  /* a reaction on its way shows at once; the server's copy takes over once it says the same */
  if(pend!==undefined&&pend===(rv[me]||''))delete RGN.rx[p.id];
  const mine=RGN.rx[p.id]!==undefined?RGN.rx[p.id]:(rv[me]||''),who={};
  for(const [u,k] of Object.entries(rv))if(u!==me)(who[k]||(who[k]=[])).push(u);
  if(mine)(who[mine]||(who[mine]=[])).unshift(me);
  const open=RGN.pick===p.id,shown=RMB_RX.filter(([k])=>(who[k]||[]).length||open);
  const btns=shown.map(([k,e,l])=>{const L=who[k]||[],c=L.length,names=L.slice(0,12).map(u=>u===me?'you':nameOf(u)),tip=c?`${l}: ${names.join(', ')}${c>12?` and ${c-12} more`:''}`:l;
    return `<button type="button" class="nw-rx-b${mine===k?' on':''}" data-act="rmb-rx" data-p="${esc(p.id)}" data-v="${k}" aria-pressed="${mine===k}" title="${esc(tip)}" aria-label="${esc(l)}${c?', '+c:''}"${can?'':' disabled'}><span aria-hidden="true">${e}</span>${c?`<span class="nw-rx-n">${c}</span>`:''}</button>`;}).join('');
  if(!btns&&!can)return '';
  return `<span class="nw-rx rmb-rx" role="group" aria-label="Reactions">${btns}${can&&!open?`<button type="button" class="nw-rx-b rmb-rx-add" data-act="rmb-pick" data-p="${esc(p.id)}" aria-expanded="false" title="Add a reaction" aria-label="Add a reaction"><span aria-hidden="true">☺+</span></button>`:''}</span>`;
}
function rmbItem({aid,p},opt){
  const mine=aid===S.uid&&!OBS,tm=!!p.of,nat=tm?null:mine?S.nation:(S.world[aid]||dormRec(aid));const nm=tm?`<b>${esc(p.nm)}</b>`:nat?nationLink(aid,nat.name,mine):'<b>A former nation</b>';const del=(aid===S.uid||S.isOwner)&&(S.mode==='world'||!!OBS&&!!S.isOwner);
  /* a message signed by the Edictum team: the team's initial, the name, the staff badge and the role */
  const who=tm?`<span class="nw-av rmb-av" aria-hidden="true">${esc((p.nm||'E').charAt(0).toUpperCase())}</span>${nm}${STAFF_PILL}${p.rl?`<span class="hint rmb-rl">${esc(p.rl)}</span>`:''}`:`${nat?`<span class="mflag">${flagSVG(nat.flag,'Flag of '+nat.name)}</span>`:''}${nm}${nat?shopBadge(nat,1):''}${isStaff(aid)?STAFF_PILL:''}`;
  const author=tm?(p.nm||'the Edictum team'):nat?nat.name:'a former nation';
  const replyBtn=opt.canReply?`<button type="button" class="linkish small rmb-re-b" data-act="rmb-reply" data-p="${esc(p.id)}" aria-expanded="${RGN.re===p.id}">${RGN.re===p.id?'Cancel reply':'Reply'}</button>`:'';
  const kids=opt.kids||[];
  const form=RGN.re===p.id&&opt.canReply?`<form class="rmb-form rmb-re-form" id="rmb-re-form" data-p="${esc(p.id)}"><label class="lbl" for="rmb-re-text">Reply to ${esc(author)}</label><textarea class="input" id="rmb-re-text" data-bind="rmbre" maxlength="400" rows="2" placeholder="Your reply…">${esc(RGN.reDraft)}</textarea><div class="rmb-bar"><span class="hint" id="rmb-re-count">${RGN.reDraft.length} / 400</span><span class="row"><button type="button" class="btn ghost small" data-act="rmb-reply" data-p="">Cancel</button><button class="btn" type="submit">Post reply</button></span></div></form>`:'';
  return `<li class="post${tm?' rmb-team':''}${opt.reply?' rmb-reply':''}" id="rmb-${esc(p.id)}"><div class="post-h">${who}<span class="post-t">${rel(p.t)}</span>${del?`<button class="linkish small" data-act="del-post" data-a="${esc(aid)}" data-p="${esc(p.id)}" aria-expanded="${S.rmbAsk===p.id}">Remove</button>`:aid!==S.uid&&!tm&&S.mode==='world'?`<button class="linkish small post-rep" data-act="report-post" data-a="${esc(aid)}" data-p="${esc(p.id)}">Report</button>`:''}</div>${opt.orphan?'<p class="hint rmb-orphan">In reply to an earlier message</p>':''}<p class="post-x">${esc(p.x)}</p>${del&&S.rmbAsk===p.id?`<div class="adm-ask" role="group" aria-label="Remove this message"><p>${mine?'Remove your message?':`Remove this message by ${esc(author)}?`} It is deleted for everyone and cannot be brought back.${kids.length?` Its ${kids.length===1?'reply stays':kids.length+' replies stay'} on the board.`:''}</p><div class="row"><button type="button" class="btn danger small" data-act="del-post-yes" data-a="${esc(aid)}" data-p="${esc(p.id)}">Yes, remove it</button><button type="button" class="btn ghost small" data-act="del-post-no">Keep it</button></div></div>`:''}
    <div class="post-f">${rmbReacts(p)}${replyBtn}</div>${kids.length?`<ul class="posts rmb-replies" aria-label="Replies">${kids.map(k=>rmbItem(k,{reply:true})).join('')}</ul>`:''}${form}</li>`;
}
function rmbBoardHTML(){
  if(S.mode==='local')return `<div class="info">The message board needs a connection to the region. Reload the page to try again: then you can post to ${REGION} and see other players’ nations.</div>`;
  const all=rmbAll(),byId=new Map(all.map(o=>[o.p.id,o])),kids=new Map(),tops=[];
  for(const o of all){if(o.p.re&&byId.has(o.p.re)&&!byId.get(o.p.re).p.re){let a=kids.get(o.p.re);if(!a)kids.set(o.p.re,a=[]);a.push(o);}else tops.push(o);}
  for(const a of kids.values())a.sort((x,y)=>x.p.t-y.p.t);
  const last=o=>Math.max(o.p.t,...(kids.get(o.p.id)||[]).map(k=>k.p.t));
  tops.sort((a,b)=>last(b)-last(a));
  const teamOk=rmbTeamOk(),natOk=rmbNationOk(),canPost=natOk||teamOk,team=rmbAsTeam(),sg=teamOk?cbaSign():null;
  if(RGN.re&&!(byId.has(RGN.re)&&!byId.get(RGN.re).p.re&&canPost))RGN.re='';
  /* an admin's choice of signature: the Edictum team (alone while observing) or their nation */
  const as=teamOk?`<fieldset class="nwe-as rmb-as"><legend class="lbl">Post as</legend>
    <label class="nwe-opt" for="rmb-as-team"><input type="radio" name="rmb-as" id="rmb-as-team" value="team"${team?' checked':''}><span><b>${esc(sg.nm)}</b>${sg.rl?` (${esc(sg.rl)})`:''} ${STAFF_PILL}<span class="hint">the Edictum team${OBS?', from outside the region':''}</span></span></label>
    ${natOk?`<label class="nwe-opt" for="rmb-as-nat"><input type="radio" name="rmb-as" id="rmb-as-nat" value="nation"${team?'':' checked'}><span class="nwe-opt-n"><span class="mflag">${flagSVG(S.nation.flag,'Flag of '+S.nation.name)}</span><b>${esc(fullName(S.nation))}</b></span></label>`:''}
    <p class="hint rmb-sig">The team’s name and role are set on <button type="button" class="linkish small" data-act="go" data-v="admin-board">Community boards</button> in the admin portal. Replies are signed the same way.</p></fieldset>`:'';
  const N=S.rmbN||50;
  return `${canPost?`<form class="rmb-form" id="rmb-form">${as}<label class="lbl" for="rmb-text">${teamOk?'Your message':`Post as ${esc(fullName(S.nation))}`}</label><textarea class="input" id="rmb-text" data-bind="rmb" maxlength="400" rows="3" placeholder="Address the region…">${esc(S.rmbDraft)}</textarea><div class="rmb-bar"><span class="hint" id="rmb-count">${S.rmbDraft.length} / 400</span><button class="btn" type="submit">Post message</button></div></form>`:`<div class="info" style="margin-bottom:16px">You have view-only access, so you can read the board but not post.</div>`}
    ${tops.length?`<ul class="posts">${tops.slice(0,N).map(o=>rmbItem(o,{canReply:canPost&&!o.p.re,kids:kids.get(o.p.id)||[],orphan:!!o.p.re})).join('')}</ul>${tops.length>N?`<p class="more-row"><button type="button" class="btn ghost small" data-act="rmb-more">Show older posts</button> <span class="hint">${Math.min(N,tops.length)} of ${tops.length}</span></p>`:''}`:`<div class="empty"><p class="empty-h">No messages yet</p><p>Post the first message to ${REGION}. Every player who opens this page will see it.</p></div>`}`;
}
/* the region's happenings, newest first [{t, l, x, txt}] (txt is HTML): the Region page's Happenings tab and the
   region chat's (rgcHaps) */
/* a new flag in Happenings, beside the one it replaced (round four): the save that raised it put the old one in
   n.fgH with b = its time; the new one flew until the next entry, or still flies */
function hapFlagPair(l,x){
  const H=x&&x.n&&Array.isArray(x.n.fgH)?x.n.fgH:[],i=H.findIndex(h=>h&&h.b===l.t);if(i<0||!H[i].f)return '';
  const nw=H[i+1]&&H[i+1].a===l.t?H[i+1].f:x.n.flag;if(!nw)return '';
  try{return ` <span class="hap-fl"><span class="mflag">${flagSVG(flagNorm(H[i].f),'The old flag')}</span><span aria-hidden="true">→</span><span class="mflag">${flagSVG(flagNorm(nw),'The new flag')}</span></span>`;}catch(e){return '';}
}
function regionHaps(all,now){
  const haps=[];
  for(const x of all){if(x.npc){for(const l of x.n.laws||[])if(l.t<=now&&now-l.t<36*3600e3)haps.push({t:l.t,l:{k:'issue',fx:l.fx},x});continue;}for(const l of x.n.log)if(l.k!=='issue'&&l.t>=(x.n.mvAt||0))haps.push({t:l.t,l,x});for(const a of x.n.answered||[])if(a.o>=0&&a.fx&&a.t>=(x.n.mvAt||0))haps.push({t:a.t,l:{k:'issue',fx:a.fx},x});}
  for(const x of all){if(x.npc)continue;for(const h of runHooks(HAP_SOURCES,x,now))if(h.t>=(x.n.mvAt||0))haps.push({t:h.t,l:{k:'_ext',html:h.txt},x});}
  for(const h of runHooks(HAP_REGION_SOURCES,now))haps.push({t:h.t,l:{k:'_ext',html:h.txt},x:null});
  haps.sort((a,b)=>b.t-a.t);
  const hapText=(l,x)=>{if(l.k==='_ext')return l.html;const nm=nationLink(x.id,x.n.name,x.me);
    if(l.k==='found')return `${nm} was founded in ${REGION}.`;
    if(l.k==='issue')return `${x.npc?`Following new legislation in ${nm}`:esc(chamberOf(x.n).decree('')).replace(/ of $/,'')+' of '+nm}, <span class="no-gl">${esc(l.fx)}</span>.`;
    if(l.k==='cat')return `${nm} was reclassified from ${esc(l.a)} to ${esc(l.b)}.`;
    if(l.k==='flag')return `${nm} adopted a new national flag.${hapFlagPair(l,x)}`;
    if(l.k==='disc')return `${nm} discovered ${esc(siteName(+l.a))}.`;
    if(l.k==='settle')return `${nm} has settled on ${esc(l.a)}.`;
    const tg=()=>{const t=findNation(l.a);return t?nationLink(t.id,t.n.name,t.me):esc(l.b||'a former nation');};
    if(l.k==='war')return `${nm} declared war on ${tg()}.`;
    if(l.k==='peace')return `${nm} made peace with ${tg()}${l.fx==='return'?', withdrawing from the land it had taken':''}.`;
    if(l.k==='npcwar')return `${tg()} declared war on ${nm}.`;
    if(l.k==='retire')return `${nm}’s ${esc(l.a)}${l.b?' '+esc(l.b):''} retired, and ${esc(l.fx)} took over.`;
    if(l.k==='npcleft')return `${tg()} left ${esc(l.fx)}.`;
    if(l.k==='alremove')return `${nm} removed ${tg()} from ${esc(l.fx)}.`;
    if(l.k==='reply')return `${nm} answered a matter raised by ${tg()}.`;
    if(l.k==='conq')return `${nm} seized a hex of ${esc(l.fx)} from ${tg()}.`;
    if(l.k==='lost')return `${tg()} seized a hex of ${esc(l.fx)} from ${nm}.`;
    if(l.k==='alfound')return `${nm} founded the alliance ${esc(l.b)}.`;
    if(l.k==='aljoin')return `${nm} joined ${esc(l.b)}.`;
    if(l.k==='aladmit')return `${nm} admitted ${tg()} to ${esc(l.fx||'its alliance')}.`;
    if(l.k==='alleave')return `${nm} left ${esc(l.b)}.`;
    if(l.k==='aldisband')return `${nm} dissolved ${esc(l.b)}.`;
    if(l.k==='caught')return `A spy from ${nm} was caught in ${tg()}.`;
    if(l.k==='trade')return `${nm} signed a trade deal with ${tg()}.`;
    if(l.k==='mile')return `${nm} passed ${esc(l.a)} people${l.b?` and became a ${esc(l.b)}`:''}.`;
    if(l.k==='mile0')return `${nm} has passed ${esc(l.a)} growth milestones.`;
    if(l.k==='sack')return `${nm} sacked its ${esc(l.a)}, ${esc(l.b)}.`;
    if(l.k==='leader')return `${nm} has a new leader: ${esc(l.a)} ${esc(l.b)}.`;
    if(l.k==='cur')return `${nm} renamed its national currency from the ${esc(l.a)} to the ${esc(l.b)}.`;
    if(l.k==='fxm')return `${nm}: ${esc(cuMileText(x.id,l.a,l.b,l.fx||cuOf(x.n).nm,REG.name))}`;
    if(l.k==='games')return `${nm} won ${esc(l.fx)} at ${esc(l.a)}.`;
    if(l.k==='host')return `${nm} hosted ${esc(l.a)}.`;
    if(l.k==='hostwin')return `${nm} won the right to host ${esc(l.a)}.`;
    if(l.k==='bid')return `${nm} bid to host ${esc(l.a)}.`;
    if(l.k==='capmove')return `${nm} moved its capital from ${esc(l.a)} to ${esc(l.b)}.`;
    if(l.k==='cityren')return `${nm} renamed the city of ${esc(l.b)} to ${esc(l.a)}.`;
    if(l.k==='natren')return `${nm} changed its name from ${esc(l.b)} to ${esc(l.a)}.`;
    if(l.k==='rvren')return l.b?`${nm} renamed ${esc(l.b)} to ${esc(l.a)}.`:`${nm} named a river ${esc(l.a)}.`;
    if(l.k==='wtren')return l.b?`${nm} renamed ${esc(l.b)} to ${esc(l.a)}.`:`${nm} named ${l.fx==='s'?'the sea off its coast':'a lake'} ${esc(l.a)}.`;
    if(l.k==='mrren')return l.b?`${nm} renamed ${esc(l.b)} to ${esc(l.a)}.`:`${nm} named a mountain range ${esc(l.a)}.`;
    if(l.k==='cityab')return `${nm} abandoned the city of ${esc(l.a)} on ${esc(l.fx)}.`;
    if(l.k==='bidoff')return `${nm} withdrew its bid to host ${esc(l.a)}.`;
    if(l.k==='city')return `${nm} founded the city of ${esc(l.a)} on ${esc(l.fx)}.`;
    if(l.k==='wonder')return `${nm} completed the ${esc(l.b)} in ${esc(l.a)}.`;
    if(l.k==='tradeend')return `${nm} ended a trade deal with ${tg()}.`;
    if(l.k==='shared')return `${nm} raised a matter with ${tg()}.`;
    if(l.k==='cede')return `${nm} ceded a border hex on ${esc(l.fx)} to ${tg()}.`;
    if(l.k==='hand')return `${nm} handed ${tg()} a hex on ${esc(l.fx)} taken in war.`;
    if(l.k==='take')return `${nm} annexed a border hex on ${esc(l.fx)} from ${tg()}.`;
    if(l.k==='rec')return `${nm} reclaimed ${l.a==='1'?'a hex':esc(l.a)+' hexes'} of land from the sea off ${esc(l.fx)}.`;
    if(l.k==='incident')return `Explorers from ${nm} strayed onto ${tg()}’s land.`;
    if(l.k==='repeal')return `${nm} repealed ${esc(l.b)} by decree.`;
    if(l.k==='resign')return `${nm}’s ${esc(l.a)}, ${esc(l.b)}, resigned. ${esc(l.fx)} took over.`;
    if(l.k==='ptyren')return `${nm} renamed ${esc(ptyThe(l.b))} ${esc(ptyThe(l.a))}.`;
    if(l.k==='ptyset')return `${nm} gave ${l.b==='1'?'a party a new name':'its parties new names'}, in the ${esc(String(l.a).toLowerCase())} style.`;
    if(l.k==='ptydef')return `${nm} gave its parties back their old names.`;
    return '';};
  for(const h of haps)h.txt=hapText(h.l,h.x);
  const hapsOk=haps.filter(h=>h.txt);
  return hapsOk;
}
function regionView(now){
  const all=allNations().sort((a,b)=>popNow(b.n,now)-popNow(a.n,now));
  const players=all.filter(x=>!x.npc).length,npcs=all.length-players;
  /* happenings */
  const hapsOk=regionHaps(all,now);
  const hapsHTML=`<section aria-labelledby="rgn-hap-h"><h2 class="h2 sr" id="rgn-hap-h">Happenings</h2>${hapsOk.length?`<ul class="haps">${hapsOk.slice(0,S.hapN||30).map(h=>`<li><span class="hap-t">${rel(h.t)}</span><span>${h.txt}</span></li>`).join('')}</ul>${hapsOk.length>(S.hapN||30)?'<p class="more-row"><button type="button" class="btn ghost small" data-act="hap-more">Show older happenings</button></p>':''}`:`<div class="empty"><p>Nothing has happened yet.</p></div>`}</section>`;
  const t=RGN_TABS.some(x=>x[0]===RGN.tab)?RGN.tab:'overview';RGN.tab=t;
  let alN=0;try{alN=[...politics().al.values()].filter(A=>A.srv&&A.members.length).length;}catch(e){}
  const badge={nations:`<span class="rgn-tab-n">${fmt0(all.length)}</span>`,alliances:alN?`<span class="rgn-tab-n">${alN}</span>`:''};
  const panes={overview:()=>rgnOverview(all,now),nations:()=>rgnNations(all,now),happenings:()=>hapsHTML,invite:()=>rcRegionPane(now),
    board:()=>`${cbRegionBlock()}<section class="rgn-qm" aria-labelledby="rgn-mb-h"><h2 class="h3" id="rgn-mb-h">Quick messages</h2><p class="hint rgn-qm-p">Short notes to the whole region, up to 400 characters, with replies and reactions. For a longer conversation, start a topic above.</p>${rmbBoardHTML()}</section>`,alliances:()=>{let r='';try{r=alRanking();}catch(e){}return r;}};
  return `<header class="vh"><p class="eyebrow">Region</p><h1>${REGION}</h1><p>${REG_MER?'A loose association of island and mainland states strung along the old trade meridian.':esc(REG.desc)} ${players===1?'One nation is run by a player':players+' nations are run by players'}, and ${npcs} by the computer.${dormNote()}${S.mode!=='world'&&S.mode!=='readonly'?' Other players appear here when you are signed in.':''}</p></header>
  <div class="rgn" id="rgn" data-tab="${t}">
    <div class="rgn-tabs" role="tablist" aria-label="${esc(REGION)}">${RGN_TABS.map(([k,l])=>`<button type="button" role="tab" id="rgn-tab-${k}" class="rgn-tab${k===t?' on':''}" data-act="rgn-tab" data-v="${k}" aria-selected="${k===t}" aria-controls="rgn-p-${k}" tabindex="${k===t?0:-1}">${l}${badge[k]||''}</button>`).join('')}</div>
    ${RGN_TABS.map(([k])=>`<div class="rgn-pane" id="rgn-p-${k}" data-rgn="${k}" role="tabpanel" aria-labelledby="rgn-tab-${k}">${panes[k]()}</div>`).join('')}
  </div>`;
}
function visitView(now){
  now=now||Date.now();
  const x0=findNation(S.visit);
  if(!x0){const back=`<button class="back" data-act="go" data-v="region">← ${REGION}</button>`;
    /* the region's nations are not in yet (a visit just opened on this page, natGo): not gone, only on their way */
    if(S.mode!=='local'&&!S.worldAll)return back+`<div class="empty" role="status"><p class="empty-h">Opening the nation’s page…</p></div>`;
    /* a link to a nation of another region: its page is there */
    const far=natFar(S.visit);
    if(far)return back+`<div class="empty"><p class="empty-h">${esc(far.nm)} is a nation of ${esc(regName(far.reg))}</p><p>Its page opens ${esc(regName(far.reg))} read-only. Your nation stays at home.</p>${natCan(far.reg)?`<button type="button" class="btn" data-act="visit" data-id="${esc(S.visit)}" data-reg="${esc(far.reg)}">Visit its page</button>`:`<p class="hint">${esc(natWhy(far.reg))}</p>`}</div>`;
    return back+`<div class="empty"><p class="empty-h">This nation no longer exists</p><p>It may have been dissolved by its founder.</p></div>`;}
  /* your own page is a preview: seen as a visitor without clearance would see it, and nothing on it works */
  const prev=!!x0.me&&!OBS,x=prev?{id:x0.id,n:x0.n,prev:true}:x0,n=x.n,B=vlBody(x,now);
  return `${prev?vlPrevBar(n):`<button class="back" data-act="go" data-v="region">← ${REGION}</button>`}
  <div class="vs-page${prev?' vs-prev':''}"${prev?' inert':''}>
  ${hero(n,{player:!x.npc,id:x.id,potentia:x})}
  <div class="row visit-acts"><button class="btn ghost" data-act="map-open" data-id="${esc(x.id)}">Show on the map</button>${OBS?'':`<button class="btn ghost" data-act="visit-link" data-id="${esc(x.id)}">Copy link</button>`}${OBS?`${x.npc?'':`<button class="btn ghost" data-act="dm-open" data-id="${esc(x.id)}">Send a message</button>`}<button class="btn ghost" data-act="st-open" data-id="${esc(x.id)}">Statistics and factbook</button>${x.npc||!obsStaff()?'':`<button class="btn ghost" data-act="admin-inspect" data-id="${esc(x.id)}">Inspect player</button>`}</div>`:`<button class="btn ghost" data-act="trade-go" data-id="${esc(x.id)}">Propose a trade</button><button class="btn ghost" data-act="spy-go" data-id="${esc(x.id)}">Send a spy</button><button class="btn ghost" data-act="dm-open" data-id="${esc(x.id)}">Send a message</button>${prpFriendBtn(x)}${!x.npc&&!x.me&&!x.prev&&x.id!==S.uid&&S.mode==='world'?`<button class="btn ghost" data-act="sc-send-open" data-id="${esc(x.id)}">Send Supply Cache</button>`:''}<button class="btn ghost" data-act="st-open" data-id="${esc(x.id)}">Statistics and factbook</button><button class="btn ghost" data-act="pp-view" data-id="${esc(x.id)}">View passport</button>${!x.npc&&!x.me&&x.id!==S.uid&&S.mode==='world'?`<button class="btn ghost" data-act="report-nation" data-id="${esc(x.id)}">Report</button>`:''}</div>`}
  ${hnLine(x,now)}
  ${vlNav(B.nav,x,now)}
  <div class="nation-grid vs-top">
    <article class="overview"><h2 class="h2">Overview</h2>${vlOverview(x,describe(n,x),now).map(p=>`<p>${p}</p>`).join('')}${scrCard(x)}</article>
    ${vlFactbook(x,factbook(n,now,false,x.id),now)}
  </div>
  ${B.html}
  </div>`;
}
function customSwatch(scope,key,cur,label){
  const on=!COLORS[cur];
  return `<label class="sw-custom${on?' on':''}" title="Any colour"${on?` style="--sw:${cur}"`:''}><input type="color" id="${scope}-${key}-any" value="${esc(cur.toLowerCase())}" data-flagc="${key}" data-scope="${scope}" aria-label="${label}: any colour"><span aria-hidden="true">+</span></label>`;
}
function particulars(d,scope,withRuler){
  const f=(id,label,val,max,ph)=>`<div class="field"><label for="${scope}-${id}">${label}</label><input class="input" id="${scope}-${id}" data-bind="${scope}.${id}" value="${esc(val)}" maxlength="${max}" placeholder="${esc(ph||'')}" autocomplete="off"></div>`;
  return `<div class="fields">
    ${f('motto','National motto',d.motto,80,'Strength Through Paperwork')}
    ${f('capital','Capital city',d.capital,40,'Port Alder')}
    ${f('leader','Title of your leader',d.leader,40,'President')}
    ${withRuler?f('ruler','Name of your leader (optional)',d.ruler||'',40,'Ada Brook'):''}
    ${f('currency','Currency (singular)',d.currency,30,'crown')}
    ${f('animal','National animal',d.animal,30,'otter')}
    ${f('demonym','Citizens are called',d.demonym,40,'Corvanian')}
  </div>`;
}
function pretitleSelect(val,scope){
  const opts=PRETITLES.includes(val)?PRETITLES:[val].concat(PRETITLES);
  return `<select class="input" id="${scope}-pretitle" data-bind="${scope}.pretitle">${opts.map(p=>`<option value="${esc(p)}"${p===val?' selected':''}>${esc(p)}</option>`).join('')}</select>`;
}
function previewCard(d){
  const {s}=foundStats(d.answers),cat=classify(s);
  return `<div class="pv"><canvas class="guill" data-seed="${hash(d.name||'x')%9973}" data-cx="1.02" data-cy=".97" data-alpha=".3" aria-hidden="true"></canvas><div class="pv-in">
    <p class="eyebrow" style="margin-bottom:12px">Preview</p>
    <div class="flag-frame">${flagSVG(d.flag,'Your flag')}</div>
    <p class="hero-pre">The ${esc(d.pretitle)} of</p>
    <p class="pv-name">${esc(d.name.trim()||'Unnamed')}</p>
    ${d.motto.trim()?`<p class="hero-motto">“${esc(d.motto.trim())}”</p>`:''}
    <div class="hero-cat"><span class="cat-pill">${esc(cat)}</span></div>
    <p class="hero-blurb">${esc(CAT_BLURB[cat])}</p>
    <dl class="pv-fr"><div><dt>Civil Rights</dt><dd>${CR_DESC[descIdx(s.civil)]}</dd></div><div><dt>Economy</dt><dd>${EC_DESC[descIdx(ecoStrength(s))]}</dd></div><div><dt>Political Freedom</dt><dd>${PF_DESC[descIdx(s.pol)]}</dd></div></dl>
  </div></div>`;
}
/* ───────── the front page ─────────
   The founding page is what a newcomer sees first, so besides the charter it says what Edictum is
   (HOME_FEATS), lets the visitor rule on a sample edict worded for the nation they are drafting
   (HOME_TRY: nothing chosen there counts), and shows who already lives in the region (foundLifeHTML).
   build.py reads HOME_LEDE, HOME_FEATS and HOME_FREE from here and writes them into the page itself, so
   they show before this script has loaded. HOME_TITLE is the <title> at the top of this file as well;
   the end-to-end test checks that the page reads the same before and after the script runs. */
const HOME_TITLE='Edictum · A free multiplayer nation simulator';
const HOME_LEDE='Name your country, design its flag and set out its founding principles. Then edicts start arriving on your desk, and each decision you make reshapes your nation’s freedoms, economy and character.';
const HOME_FEATS=[['law','Rule on over 3,800 edicts, each one written for your nation'],['land','Claim land and build cities on a shared hex map'],['dip','Trade, form alliances, spy or go to war with other players'],['gov','Vote in your region’s assembly and argue on its message board'],['exp','Send out expeditions, then head for the Moon and Mars']];
const HOME_FREE='Free, in your browser, with nothing to install. You play as a guest straight away, and can keep your nation on every device with Google, Discord, Microsoft or an email address.';
const HOME_TRY=['counterfeit','animal','trains','smoking','welfare'];
/* the draft as a nation, with the defaults found() would use, for wording the sample edict */
function homeNation(d){
  const nm=d.name.trim()||'your nation';
  return {npc:true,name:nm,pretitle:d.pretitle,leader:d.leader.trim()||'Leader',currency:d.currency.trim()||'crown',animal:d.animal.trim()||'otter',capital:d.capital.trim()||'Port Alder',demonym:d.demonym.trim()||demonymOf(nm)};
}
function homeTryHTML(){
  const T=S.hmTry||(S.hmTry={i:0,o:null}),is=ISSUE_BY_ID[HOME_TRY[T.i%HOME_TRY.length]];if(!is)return '';
  const n=homeNation(S.draft),ch=chamberOf(n),opt=T.o==null?null:is.o[T.o];
  const head=`<p class="eyebrow">Try an edict</p><p class="form-code">Edictum ${roman(is.no)} · ${esc(ch.house)} of ${esc(n.name)}</p><h2 class="hm-try-t" id="hm-try-h">${esc(fill(is.t,n))}</h2><p class="hm-try-q">${esc(fill(is.q,n))}</p>`;
  if(!opt)return head+`<ol class="hm-opts">${is.o.map((o,i)=>`<li><button type="button" class="hm-opt" data-act="hm-try" data-o="${i}"><span class="hm-opt-n" aria-hidden="true">${roman(i+1)}</span><span>${esc(fill(o.t,n))}</span></button></li>`).join('')}</ol><p class="hint hm-try-h">A sample to try: nothing you choose here counts.</p>`;
  const e=opt.e||{},chg=Object.keys(e).filter(k=>STATS[k]&&typeof e[k]==='number'&&e[k]).sort((a,b)=>Math.abs(e[b])-Math.abs(e[a])).slice(0,4);
  const pol=Object.keys(e.p||{}).filter(p=>e.p[p]&&POLICIES[p]);
  return head+`<div class="hm-res" id="hm-res" tabindex="-1"><p class="hm-fx">${esc(ch.decree(n.name))}, ${esc(fill(opt.fx,n))}.</p>
    ${chg.length||pol.length?`<ul class="hm-chg" aria-label="What would change">${chg.map(k=>{const g=STATS[k].g*Math.sign(e[k]);return `<li class="${g>0?'up':g<0?'down':''}">${STATS[k].n} <b aria-hidden="true">${e[k]>0?'▲':'▼'}</b><span class="tut-sr">${e[k]>0?'rises':'falls'}</span></li>`;}).join('')}${pol.map(p=>`<li><b>Enacted</b> · ${esc(POLICIES[p][0])}</li>`).join('')}</ul>`:''}
    <p class="hint">That was only a sample. Once ${esc(foundNm(S.draft))} is founded, real edicts arrive on your desk, written for it. Every decision moves its freedoms, economy and society, and over hundreds of them no two nations turn out alike.</p>
    <div class="row hm-try-go">${S.nation||S.foundFull?'':`<button type="button" class="btn small" data-act="hm-found-now">Found ${esc(foundNm(S.draft))}</button>`}<button type="button" class="btn ghost small" data-act="hm-next">Try another edict</button></div></div>`;
}
function homeTryPaint(focus){
  const el=document.getElementById('hm-try');if(!el)return;el.innerHTML=homeTryHTML();
  if(focus){const f=document.getElementById('hm-res')||el.querySelector('.hm-opt');if(f)try{f.focus({preventScroll:true});}catch(e){}}
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='hm-try'){if(!S.hmTry)S.hmTry={i:0,o:null};S.hmTry.o=+el.dataset.o;homeTryPaint(true);return;}
  if(a==='hm-next'){S.hmTry={i:((S.hmTry&&S.hmTry.i)||0)+1,o:null};homeTryPaint(true);return;}
});
function foundNm(d){return fullName({pretitle:d.pretitle,name:d.name.trim()||'your nation'}).replace(/^The /,'the ');}
/* the Found button beside the preview, and the phone's bar at the foot of the screen: both submit the charter */
function foundGo(d){return `<div class="found-go"><button class="btn big" type="submit" form="found-form" id="found-now"><span>Found <span class="found-nm">${esc(foundNm(d))}</span></span></button><p class="hint">You can fill in or change everything else later, and the name itself in Settings.</p></div>`;}
function foundBarHTML(d){
  const {s}=foundStats(d.answers);
  return `<span class="mflag">${flagSVG(d.flag,'Your flag')}</span><span class="found-bar-t"><b class="found-bar-n">${esc(d.name.trim()||'Unnamed')}</b><span>${esc(classify(s))}</span></span><button class="btn" type="submit" form="found-form" id="found-now-bar" aria-label="Found ${esc(foundNm(d))}">Found now</button>`;
}
function foundBarPaint(){const b=document.getElementById('found-bar');if(b)b.innerHTML=foundBarHTML(S.draft);}
/* the bar steps aside once the charter's own Found button is on screen */
function foundBarCheck(){const b=document.getElementById('found-bar');if(!b)return;const f=document.querySelector('.found-submit');b.classList.toggle('off',!!f&&f.getBoundingClientRect().top<innerHeight);}
window.addEventListener('scroll',foundBarCheck,{passive:true});
window.addEventListener('resize',foundBarCheck,{passive:true});
render=(f=>function(){const r=f.apply(this,arguments);foundBarCheck();return r;})(render);
function foundView(){
  if(S.foundHelp)return foundHelpView();
  if(!S.foundFull&&!sgCarry()&&!wrCarryMine())return hmView();
  hmAutoFlag();
  const d=S.draft,{s}=foundStats(d.answers),cat=classify(s);
  return `<div class="found">
    <header class="found-head"><span class="wordmark">Edictum</span><span class="brand-sub">A nation simulator · Region of ${REGION}</span></header>
    ${sgRestartNote(d)}${sgCarry()||wrCarryMine()?'':'<p class="found-back"><button type="button" class="linkish" data-act="found-back"><span aria-hidden="true">← </span>Back to the front page</button></p>'}<div class="found-intro"><p class="eyebrow">Charter of foundation</p><h1 class="display">Found a nation</h1>
      <p class="lede">${esc(HOME_LEDE)}</p><p class="found-how">New to Edictum? <button type="button" class="linkish" data-act="found-help">Read how to play</button></p></div>
    ${foundRegionBox()}<div class="found-grid">
      <form class="found-form" id="found-form" novalidate>
        <fieldset class="fs"><legend class="fs-l"><span class="fs-n">I</span>Name</legend>
          <div class="fields">
            <div class="field"><label for="d-pretitle">Type of state</label>${pretitleSelect(d.pretitle,'d')}</div>
            <div class="field"><label for="d-name">Name of your nation</label><div class="name-row"><input class="input" id="d-name" data-bind="d.name" value="${esc(d.name)}" maxlength="40" autocomplete="off" required><button type="button" class="btn ghost" data-act="suggest-name">Suggest</button></div></div>
          </div>
          ${S.foundErr?`<p class="err" style="margin-top:10px">${esc(S.foundErr)}</p>`:''}
          <p class="hint" style="margin-top:10px">Your nation’s name can be changed in Settings later, a few times a week. Everything else can be changed freely.</p>
        </fieldset>
        <fieldset class="fs"><legend class="fs-l"><span class="fs-n">II</span>Particulars<span class="fs-opt">Optional</span></legend>${particulars(d,'d')}</fieldset>
        <fieldset class="fs"><legend class="fs-l"><span class="fs-n">III</span>Flag<span class="fs-opt">Optional</span></legend>${flagDesigner(d.flag,'d')}</fieldset>
        <fieldset class="fs"><legend class="fs-l"><span class="fs-n">IV</span>Founding principles<span class="fs-opt">Optional</span></legend>
          <p class="muted" style="margin-bottom:12px">Your answers set your starting freedoms. Edicts will move them from there.</p>
          <div class="qs">${QUESTIONS.map((q,i)=>`<div class="q"><p>${q.q}</p><div class="seg" role="radiogroup" aria-label="${esc(q.q)}">${['Disagree','Unsure','Agree'].map((l,j)=>`<button type="button" id="q${i}-${j}" role="radio" aria-checked="${d.answers[i]===j}" class="seg-b${d.answers[i]===j?' on':''}" data-act="answer-q" data-i="${i}" data-j="${j}">${l}</button>`).join('')}</div></div>`).join('')}</div>
          <p class="q-result">Your nation would be classed as: <b>${esc(cat)}</b>.</p>
        </fieldset>
        <div class="found-submit"><button class="btn big" type="submit" id="found-btn"${regDisabled(REG.id)?' disabled':''}><span>Found <span class="found-nm" id="found-name">${esc(foundNm(d))}</span></span></button><p class="hint found-legal">By founding a nation you agree to the <a href="/terms" target="_blank" rel="noopener">terms</a>. The <a href="/privacy" target="_blank" rel="noopener">privacy notice</a> says what the game keeps about you.</p><p class="hint">Your first two edicts will be waiting on your desk. Later, in Settings, you can add your leader’s name, a national language, religion, sport, dish and anthem, choose your map colour, and pick which kinds of edict you get.</p></div>
      </form>
      <aside class="found-side" aria-label="Your nation"><div class="found-preview" id="found-preview">${previewCard(d)}</div>${foundGo(d)}</aside>
    </div>
    <div class="found-bar" id="found-bar">${foundBarHTML(d)}</div>
  </div>`;
}

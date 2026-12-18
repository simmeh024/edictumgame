/* ───────── statistics ─────────
   How players use the game, for the whole world or any one region. functions/stats.js counts it on the server from
   every nation's save and every sign-in account (and keeps the count ten minutes), and jobs/stats records the headline
   figures every night for the daily history. Charts are plain HTML in the theme's colours: one series each, every value
   in the game's own tooltip on hover (data-tip), the latest under the chart, and all of them as a table too. */
const ADMST={reg:'',d:{},busy:false,err:'',exp:'',expMsg:''};
const ST_FEAT={settled:'Settled a capital',land:'Claimed land',build:'Has a building',cities:'Has two cities or more',trade:'In a trade deal',explore:'Explored a site',alliance:'In an alliance',war:'At war',letters:'Wrote to another nation',assembly:'Took part in the Assembly',games:'Entered an event at the Games',covert:'Ran a covert operation',desk:'Cleared a daily desk',space:'On the Moon, Mars or the belt',moved:'Moved to another region',holiday:'On holiday now',access:'Uses an accessibility setting'};
async function stLoad(refresh){
  if(ADMST.busy)return;const reg=ADMST.reg;ADMST.busy=true;ADMST.err='';render();
  try{const d=await adminRequest({op:'stats',reg,refresh:!!refresh});if(refresh){ADMST.d={};ADMST.natD={};}ADMST.d[reg]=d;}
  catch(e){ADMST.err=e.message||'The statistics could not be counted.';}
  finally{ADMST.busy=false;if(S.view==='admin-stats')render();}
}
const stN=v=>v==null?'–':numFmt(Number(v),'en-GB',0,1);
const stPc=(k,of)=>of?Math.round(k/of*100)+'%':'–';
const stDay=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short'});
const stTxt=(v,d)=>{try{return tutTxt(v,S.nation);}catch(e){return d;}};
/* a column per day, oldest first: rows [[label, value]]; alt {h, f} adds the value said another way (f(value)) to each
   day's tip and a table column headed h (the Shop's euros in pesos) */
function stCols(title,hint,rows,unit,alt){
  if(!rows.length)return '';
  const ax=v=>alt?' · '+alt.f(v):'';
  const max=Math.max(1,...rows.map(r=>r[1]||0)),last=rows[rows.length-1],def=`${last[0]}: ${stN(last[1])} ${unit}${ax(last[1])}`;
  return `<figure class="adst-fig"><h3>${esc(title)}</h3>${hint?`<p class="hint">${hint}</p>`:''}
    <div class="adst-cols" role="img" aria-label="${esc(title)}: ${rows.length} days, from ${esc(rows[0][0])} to ${esc(last[0])}; most ${stN(max)}, latest ${stN(last[1])}"><span class="adst-max">${stN(max)}</span>
      ${rows.map(([l,v,m])=>`<span class="adst-c${m&&m.length?' rel':''}" data-tip="${esc(l)}: ${stN(v)} ${esc(unit)}${esc(ax(v))}${m&&m.length?esc(' · ◆ '+m.join(' · ')):''}">${v?`<i style="height:${(v/max*100).toFixed(1)}%"></i>`:''}</span>`).join('')}</div>
    <div class="adst-axis" aria-hidden="true"><span>${esc(rows[0][0])}</span><span>${esc(last[0])}</span></div>
    <p class="adst-tip">Latest: ${esc(def)}</p>
    <details class="adst-tbl"><summary>Show as a table</summary><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Day</th><th class="num">${esc(cap1(unit))}</th>${alt?`<th class="num">${esc(alt.h)}</th>`:''}</tr></thead><tbody>${rows.slice().reverse().map(([l,v])=>`<tr><td>${esc(l)}</td><td class="num">${stN(v)}</td>${alt?`<td class="num">${esc(alt.f(v))}</td>`:''}</tr>`).join('')}</tbody></table></div></details></figure>`;
}
/* a share as a bar: k of `of` */
const stBar=(label,k,of,note)=>`<div class="adst-row"><span class="adst-l">${label}</span><span class="adst-meter" aria-hidden="true"><i style="width:${of?Math.min(100,k/of*100).toFixed(1):0}%"></i></span><span class="adst-v">${stPc(k,of)} <span class="hint">${stN(k)}${note||''}</span></span></div>`;
/* rulings by weekday and hour, moved from UTC into this browser's time zone, Monday first */
function stHours(h){
  const off=Math.round(-new Date().getTimezoneOffset()/60),L=Array(168).fill(0);h.forEach((v,i)=>{L[(i+off+168)%168]+=v;});
  const max=Math.max(...L),days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],hh=x=>String(x%24).padStart(2,'0')+':00';
  if(!max)return '<p class="hint">No edicts decided in the last 30 days.</p>';
  const top=L.indexOf(max),zone='UTC'+(off>=0?'+':'−')+Math.abs(off);
  return `<figure class="adst-fig"><p class="hint">Edicts decided in the last 30 days, by weekday and hour in your time (${zone}). The darker the square, the more were decided. Busiest: ${days[Math.floor(top/24)]}s ${hh(top)}–${hh(top+1)}.</p>
    <div class="adst-heat" role="img" aria-label="Edicts decided by weekday and hour; busiest ${days[Math.floor(top/24)]}s ${hh(top)}">
      ${[1,2,3,4,5,6,0].map(d=>`<span class="adst-hl">${days[d].slice(0,3)}</span>${L.slice(d*24,d*24+24).map((v,k)=>`<span class="adst-h" data-tip="${days[d]}s ${hh(k)}–${hh(k+1)}: ${stN(v)} edicts decided" style="${v?`background:color-mix(in srgb,var(--accent) ${Math.round(15+85*v/max)}%,var(--sheet-2))`:''}"></span>`).join('')}`).join('')}
      <span></span>${[0,6,12,18].map(k=>`<span class="adst-hx">${hh(k)}</span>`).join('')}</div>
    <p class="adst-tip">Hover over a square for its count.</p></figure>`;
}
function stEdicts(d){
  const E=d.edicts.top;if(!E.length)return '<p class="hint">No edicts decided in the last 30 days.</p>';
  const cut=s=>{s=String(s||'');return s.length>140?s.slice(0,139)+'…':s;};
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Edict</th><th class="num">Decided</th><th>Most chosen answer</th><th class="num">Set aside</th></tr></thead><tbody>${E.map(e=>{
    const is=ISSUE_BY_ID[e.id],best=Object.entries(e.o).sort((a,b)=>b[1]-a[1])[0],o=is&&best?is.o[+best[0]]:null;
    return `<tr><td>${is?admeText(is.t):`<code>${esc(e.id)}</code>`}</td><td class="num">${stN(e.n)}</td><td>${o?`${admeText(cut(o.t))} <span class="hint">${stPc(best[1],e.n)}</span>`:'–'}</td><td class="num">${stN(e.skip)}</td></tr>`;}).join('')}</tbody></table></div>`;
}
function stRegions(d){
  const R=d.regions.slice().sort((a,b)=>b.a30-a.a30||b.nations-a.nations||(regName(a.reg)<regName(b.reg)?-1:1));
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Region</th><th class="num">Nations</th><th class="num">Active today</th><th class="num">This week</th><th class="num">This month</th><th class="num">New this week</th><th class="num">Edicts today</th><th class="num">Board posts this week</th></tr></thead><tbody>
    ${R.map(r=>`<tr><td><button type="button" class="linkish" data-act="st-reg" data-v="${esc(r.reg)}">${esc(regName(r.reg))}</button></td><td class="num">${stN(r.nations)}</td><td class="num">${stN(r.a1)}</td><td class="num">${stN(r.a7)}</td><td class="num">${stN(r.a30)}</td><td class="num">${stN(r.new7)}</td><td class="num">${stN(r.dec1)}</td><td class="num">${stN(r.posts&&r.posts.week)}</td></tr>`).join('')}</tbody></table></div>`;
}
/* ───────── more statistics: content use, regions and social, operations (functions/stats-more.js) ───────── */
const ST_REACH={museum:'Has a Museum collection',press:'Runs a newspaper (Dispatch)',mission:'Mission Control letters',willow:'Willow Street letters',edicts:'Has an edict in force',achievements:'Has an achievement'};
const stTbl=(head,rows)=>`<div class="tbl-wrap"><table class="tbl"><thead><tr>${head.map(h=>`<th${h[1]?' class="num"':''}>${h[0]}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
const stFold=(sum,body)=>`<details class="adst-tbl"><summary>${sum}</summary>${body}</details>`;
const stDesk=k=>{const rare=k.startsWith('rare:'),b=rare?k.slice(5):k;let t=b;try{t=DD_TASKS[b]?DD_TASKS[b].t(1):b;}catch(e){}return (rare?'Rare: ':'')+t;};
function stContent(d){
  const M=d.more.content,n=M.nations,P=Object.keys(POLICIES),E=P.map(k=>[k,M.edicts[k]||0]).sort((a,b)=>b[1]-a[1]),none=E.filter(x=>!x[1]);
  const A=ACH.map(a=>[a,M.ach[a.id]||0]).sort((a,b)=>b[1]-a[1]),never=A.filter(x=>!x[1]),rare=A.filter(x=>x[1]).slice(-15).reverse();
  const reach=Object.entries(Object.assign({},ST_FEAT,ST_REACH)).filter(([k])=>k!=='holiday').map(([k,l])=>[l,M.reach[k]||0]).sort((a,b)=>b[1]-a[1]);
  const desk=Object.entries(M.desk).sort((a,b)=>b[1].shown-a[1].shown);
  return `<div class="adst-grid">
    <div class="adst-fig"><h3>Edicts in force</h3><p class="hint">Of ${stN(n)} nations, how many have each edict in force now. ${stN(none.length)} of ${stN(P.length)} edicts are in force nowhere.</p>
      <div class="adst-rows">${E.slice(0,10).map(([k,v])=>stBar(esc(POLICIES[k][0]),v,n)).join('')}</div>
      ${stFold(`All ${stN(P.length)} edicts`,stTbl([['Edict'],['Nations',1],['Share',1]],E.map(([k,v])=>`<tr><td>${esc(POLICIES[k][0])}</td><td class="num">${stN(v)}</td><td class="num">${stPc(v,n)}</td></tr>`)))}
      ${none.length?stFold(`In force nowhere (${stN(none.length)})`,`<p class="hint">${none.map(([k])=>esc(POLICIES[k][0])).join(' · ')}</p>`):''}</div>
    <div class="adst-fig"><h3>Achievement rarity</h3><p class="hint">Of ${stN(n)} nations. ${stN(never.length)} of ${stN(ACH.length)} achievements nobody has earned yet: too hard, or broken?</p>
      <div class="adst-rows">${rare.map(([a,v])=>stBar(esc(a.n),v,n)).join('')}</div>
      ${stFold(`All ${stN(ACH.length)} achievements`,stTbl([['Achievement'],['Nations',1],['Share',1]],A.map(([a,v])=>`<tr><td>${esc(a.n)} <span class="hint">${esc(a.d||'')}</span></td><td class="num">${stN(v)}</td><td class="num">${stPc(v,n)}</td></tr>`)))}
      ${never.length?stFold(`Never earned (${stN(never.length)})`,`<p class="hint">${never.map(([a])=>esc(a.n)).join(' · ')}</p>`):''}</div>
    <div class="adst-fig"><h3>Feature reach</h3><p class="hint">Of the ${stN(M.active30)} nations active this month, how many use each part of the game.</p>
      <div class="adst-rows">${reach.map(([l,v])=>stBar(esc(l),v,M.active30)).join('')}</div></div>
    <div class="adst-fig"><h3>Daily desk</h3><p class="hint">Today’s and yesterday’s desks of ${stN(M.deskNations)} nations active this month: ${stPc(M.deskClear,M.deskNations)} cleared all three. By task, how often it was done once given.</p>
      <div class="adst-rows">${desk.length?desk.map(([k,v])=>stBar(esc(stDesk(k)),v.done,v.shown,` of ${stN(v.shown)}`)).join(''):'<p class="hint">No desks in the last two days.</p>'}</div></div>
    ${stDeep(M)}
  </div>`;
}
/* deep-sea finds (functions/stats-more.js, content.ds): every haul so far by the Harbour its ship sailed from, and by depth */
function stDeep(M){
  const D=M.ds;if(!D)return '';
  return `<div class="adst-fig"><h3>Deep-sea finds</h3><p class="hint">${stN(D.nations)} ${D.nations===1?'nation has':'nations have'} brought home ${stN(D.hauls)} ${D.hauls===1?'haul':'hauls'} from finds at sea, ${stN(D.leg)} of them legendary (${stN(D.al)} from the abyss). ${stN(D.sailing)} of the ${stN(M.active30)} nations active this month sent a salvage ship in the last week. By the Harbour the ship sailed from:</p>
      <div class="adst-rows">${DS_HL_N.map((l,i)=>stBar(esc(cap1(l)),D.h[i]||0,D.hauls)).join('')}</div>
      ${stFold('By depth',`<div class="adst-rows">${DS_BAND_S.map((l,i)=>stBar(esc(l),D.b[i]||0,D.hauls)).join('')}</div>`)}</div>`;
}
function stSocial(d){
  const S2=d.more.social,R=d.more.regions,regs=Object.entries(R).sort((a,b)=>b[1].nations-a[1].nations);
  const forecast=(id,r)=>{const cap=regCap(id),per=r.weeks.slice(-4).reduce((a,b)=>a+b,0)/4,left=cap-r.a30;if(left<=0)return 'Full now';if(!per)return 'No growth';const w=left/per;return w>104?'Over two years':'In about '+(w<1.5?'a week':Math.round(w)+' weeks');};
  return `${regs.length?`<h3 class="help-h3">Region fill and growth</h3><p class="hint">Fill is this month’s active nations against the region’s room. The forecast takes the last four weeks’ foundings, so it is rough.</p>
    ${stTbl([['Region'],['Nations',1],['Active this month',1],['Room',1],['Fill',1],['Founded per week (8 weeks)'],['Full'],['Alliances',1],['Allied',1],['No contacts',1]],regs.map(([id,r])=>`<tr><td>${esc(regName(id))}</td><td class="num">${stN(r.nations)}</td><td class="num">${stN(r.a30)}</td><td class="num">${stN(regCap(id))}</td><td class="num">${stPc(r.a30,regCap(id))}</td><td>${r.weeks.join(' · ')}</td><td>${esc(forecast(id,r))}</td><td class="num">${stN(r.alliances)}</td><td class="num">${stN(r.inAlliance)}</td><td class="num">${stN(r.loners)}</td></tr>`))}`:''}
    <div class="adst-grid">
    <div class="adst-fig"><h3>Contacts</h3><p class="hint">Of the ${stN(S2.active30)} nations active this month.</p><div class="adst-rows">
      ${stBar('In an alliance',S2.allied,S2.active30)}${stBar('Wrote a letter',S2.writers,S2.active30)}${stBar('In a trade deal',S2.traders,S2.active30)}${stBar('No contact with any nation',S2.loners,S2.active30)}</div></div>
    <div class="adst-fig"><h3>Alliance sizes</h3><p class="hint">${stN(S2.alliances)} ${S2.alliances===1?'alliance':'alliances'}, by members (players).</p><div class="adst-rows">
      ${['1','2-4','5-9','10+'].map(k=>stBar(k==='1'?'One member':k+' members',S2.sizes[k]||0,S2.alliances)).join('')}</div></div>
    ${S2.types?`<div class="adst-fig"><h3>Alliance types</h3><p class="hint">How many alliances of each type.</p><div class="adst-rows">${AL_TY_KEYS.map(t=>stBar(AL_TY_UI[t].n,S2.types[t]||0,S2.alliances)).join('')}</div></div>`:''}
    ${stCols('Posts each day','Board posts, news comments and Community Board posts.',S2.posts.map(x=>[stDay(x.d),x.n]),'posts')}
  </div>`;
}
function stOps(d){
  const O=d.more.ops,T=O.tickets,B=O.bugs,days=O.days;
  return `<div class="adst-grid">
    ${stCols('Players with the game open each day','Players whose game reported its save health (last 7 days).',days.map(x=>[stDay(x.d),x.players]),'players')}
    ${stCols('Tabs with a save error each day','Game tabs that reported a save error.',days.map(x=>[stDay(x.d),x.errors]),'tabs')}
    ${stCols('Tabs with a save conflict each day','Game tabs where a save met a newer copy (another device).',days.map(x=>[stDay(x.d),x.conflicts]),'tabs')}
    <div class="adst-fig"><h3>Sessions</h3><p class="hint">${stN(O.players7)} players in the last 7 days opened the game in ${stN(O.tabsPerPlayerDay)} tabs a day each (the median). Session length is not recorded: a report keeps only its latest time.</p>
      ${O.errors.length?`<h3 class="help-h3">Save errors</h3>`+stTbl([['Error'],['Tabs',1]],O.errors.map(([e,v])=>`<tr><td><code>${esc(e)}</code></td><td class="num">${stN(v)}</td></tr>`)):'<p class="hint">No save errors reported.</p>'}</div>
  </div>
  <h3 class="help-h3">Pages visited</h3><p class="hint">The page each game tab was on when it last reported, in the last 7 days.</p>
  <div class="adst-rows">${O.pages.slice(0,25).map(p=>stBar(esc(p.pg),p.players,O.players7,` players · ${stN(p.tabs)} tabs`)).join('')}</div>
  <h3 class="help-h3">Bugs and support</h3><p class="hint">The last 90 days. ${stN(B.n)} bug ${B.n===1?'report':'reports'} (${Object.entries(B.st).map(([k,v])=>`${stN(v)} ${esc(k)}`).join(', ')||'none'}); ${stN(T.n)} support ${T.n===1?'ticket':'tickets'}, ${stN(T.open)} open of which ${stN(T.unanswered)} unanswered. The team’s first answer came after ${stN(T.firstAnswerH)} hours (the median of ${stN(T.answered)}).</p>
  ${stTbl([['Week from'],['Bug reports',1],['Tickets',1]],O.weeks.slice().reverse().map(w=>`<tr><td>${esc(fmtDate(w.w))}</td><td class="num">${stN(w.bugs)}</td><td class="num">${stN(w.tickets)}</td></tr>`))}`;
}
/* ───────── what nations do: the Activity and Nations tabs (functions/stats-acts.js) ─────────
   Activity counts the timed actions nations' records keep (an edict decided, a building or an upgrade started, a hex
   claimed, a war declared …) today, this week and day by day, the event log's last week, the buildings standing and each
   nation's play style this week. Nations lists every nation (500 at most, the most recently active first) with what it
   did lately, filtered, sorted and opened in full (admin op 'statsNation'). The page is split into tabs (ST_TABS). */
const ST_TABS=[['overview','Overview'],['activity','Activity'],['nations','Nations'],['players','Players'],['content','Content'],['research','Research'],['regions','Regions'],['ops','Operations']];
Object.assign(ADMST,{tab:'overview',act:'build',q:'',sort:'t',style:'',nat:'',natD:{},natBusy:'',natErr:''});
const ST_ACT={edict:['Edicts decided','edicts'],build:['Buildings started','buildings'],upgrade:['Upgrades and retools started','upgrades'],claim:['Hexes claimed','hexes'],city:['Cities founded','cities'],trade:['Trades signed or offered','trades'],war:['Wars declared','wars'],conq:['Hexes taken in war','hexes'],peace:['Peace made','treaties'],ally:['Alliance moves','moves'],spy:['Spy missions','missions'],exp:['Expeditions','expeditions'],vote:['Assembly votes','votes']};
const ST_STYLE={builder:['Builder','buildings and upgrades'],expander:['Expander','land and new cities'],warlord:['Warlord','wars, conquests and spies'],trader:['Trader','trade deals and offers'],diplomat:['Diplomat','alliances and peace'],politician:['Politician','votes in the Assembly'],explorer:['Explorer','expeditions'],edicts:['Edicts only','decided edicts and nothing else'],quiet:['Quiet','nothing this week']};
const ST_LIFE={iss:'Edicts decided',build:'Buildings finished',wonder:'Wonders finished',claim:'Hexes claimed',cities:'Cities founded',conq:'Hexes taken in war',lostc:'Hexes lost in war','log:war':'Wars declared','log:peace':'Peace made','log:trade':'Trade deals signed',deal:'Trade offers made',spy:'Spy missions',exp:'Expeditions',dm:'Letters written','asm:vote':'Assembly votes',games:'Games entered','medal:g':'Gold medals'};
/* the event log's kinds: [group, what happened]; {a}, {b} and {fx} are the entry's own fields */
const ST_LOG_G={war:'War and spies',dip:'Diplomacy and trade',land:'Land and cities',gov:'Government',cult:'Culture, wonders and the Games',other:'Other'};
const ST_LOG={found:['land','Was founded'],war:['war','Declared war on {b}'],npcwar:['war','{b} declared war on it'],conq:['war','Took a hex of {fx} from {b}'],lost:['war','Lost a hex of {fx} to {b}'],peace:['war','Made peace with {b}'],hand:['war','Handed a hex on {fx} taken in war to {b}'],caught:['war','Had a spy caught by {b}'],incident:['war','Had an expedition stray onto {b}’s land'],cta:['war','Called {b} to arms against {fx}'],
  trade:['dip','Signed a trade deal with {b}'],tradeend:['dip','Saw a trade deal with {b} end'],tradeno:['dip','Declined a trade offer from {b}'],shared:['dip','Shared an edict with {b}'],reply:['dip','Answered an edict {b} shared'],cede:['dip','Ceded a border hex on {fx} to {b}'],take:['dip','Annexed a border hex on {fx} from {b}'],lswap:['dip','Gave up a hex on {a} for free land on {fx}'],
  alfound:['dip','Founded the alliance {b}'],aljoin:['dip','Joined {b}'],aladmit:['dip','Admitted {b} to its alliance'],alremove:['dip','Removed {b} from its alliance'],alleave:['dip','Left {b}'],aldisband:['dip','Dissolved {b}'],npcleft:['dip','Was left by {b}'],
  settle:['land','Settled on {a}'],city:['land','Founded the city of {a} on {fx}'],cityren:['land','Renamed the city of {b} {a}'],cityab:['land','Abandoned the city of {a}'],move:['land','Moved to {fx}'],wake:['land','Woke after {a} days asleep'],autoland:['land','Took {a} hexes of land on its own'],rec:['land','Reclaimed land off {fx} from the sea'],provon:['land','Drew {a} provinces'],provmrg:['land','Merged the provinces {a} and {b}'],provdraw:['land','Drew suggested borders: {a} {b}'],rvren:['land','Named a river {a}'],wtren:['land','Named a lake or sea {a}'],mrren:['land','Named a mountain range {a}'],warehouse:['land','Fitted {fx} in {a}'],mile:['land','Passed {a} people'],
  govnew:['gov','Made {b} Governor of {a}'],govsack:['gov','Sacked {b}, Governor of {a}'],sack:['gov','Sacked the {a}, {b}'],leader:['gov','Saw {a} {b} take office'],resign:['gov','Saw its leader resign'],retire:['gov','Saw its leader retire'],repeal:['gov','Repealed a law'],restore:['gov','Restored {b}'],cur:['gov','Renamed its currency the {b}'],fxm:['gov','Passed a currency milestone'],flag:['gov','Adopted a new flag'],sym:['gov','Could choose a new national symbol'],cat:['gov','Was reclassified as {b}'],
  wonder:['cult','Finished the {b} in {a}'],wndr:['cult','Earned a region wonder reward'],damr:['cult','Took a share of the Great Dam'],games:['cult','Won {fx} at {a}'],gres:['cult','Took part in {a}'],host:['cult','Hosted {a}'],hostwin:['cult','Won the right to host {a}'],bid:['cult','Bid to host {a}'],bidoff:['cult','Withdrew a bid to host the Games'],disc:['cult','Made a discovery']};
function stLogText(e){
  const L=ST_LOG[e.k];if(!L)return `Logged “${esc(e.k)}”`;
  return L[1].replace(/\{(a|b|fx)\}/g,(m,f)=>{const v=String(e[f]||'');return v&&!/^[A-Za-z0-9_-]{20,}$/.test(v)?esc(v):f==='b'?'another nation':'somewhere';});
}
const stSec=(t,hint,body,id)=>`<section class="adst-sec"${id?` id="${id}"`:''}><h2 class="h2">${t}</h2>${hint?`<p class="hint">${hint}</p>`:''}${body}</section>`;
const stStyleChip=s=>s&&ST_STYLE[s]?`<span class="adst-style s-${esc(s)}" data-tip="${esc(ST_STYLE[s][0]+': mostly '+ST_STYLE[s][1])}">${esc(ST_STYLE[s][0])}</span>`:'<span class="hint">–</span>';
const stActWord=(k,n)=>`${stN(n)} ${ST_ACT[k]?ST_ACT[k][0].toLowerCase():k}`;
const stNatBtn=(id,name)=>`<button type="button" class="linkish" data-act="st-nat" data-id="${esc(id)}">${esc(name||'A nation')}</button>`;
const ST_LAST={found:'Was founded',war:'Declared war',conq:'Took a hex in war',peace:'Made peace',hand:'Handed over a hex',cta:'Called an ally to arms',trade:'Signed a trade deal',tradeend:'A trade deal ended',tradeno:'Declined a trade offer',shared:'Shared an edict',reply:'Answered a shared edict',cede:'Ceded a hex',take:'Annexed a hex',lswap:'Swapped a hex',
  alfound:'Founded an alliance',aljoin:'Joined an alliance',aladmit:'Admitted an ally',alremove:'Removed an ally',alleave:'Left an alliance',aldisband:'Dissolved an alliance',settle:'Settled',city:'Founded a city',cityren:'Renamed a city',cityab:'Abandoned a city',move:'Moved region',autoland:'Took land',rec:'Reclaimed land',provon:'Drew provinces',provmrg:'Merged provinces',provdraw:'Drew suggested borders',rvren:'Named a river',wtren:'Named a lake or sea',mrren:'Named a mountain range',warehouse:'Upgraded a warehouse',
  govnew:'Appointed a governor',govsack:'Sacked a governor',sack:'Sacked a minister',leader:'Changed leader',resign:'Leader resigned',retire:'Leader retired',repeal:'Repealed a law',cur:'Renamed the currency',flag:'Adopted a flag',wonder:'Finished a wonder',wndr:'Earned a wonder reward',damr:'Shared in the Great Dam',games:'Won a medal',gres:'Took part in the Games',host:'Hosted the Games',hostwin:'Won a bid to host',bid:'Bid to host the Games',bidoff:'Withdrew a bid',disc:'Made a discovery'};
/* the latest thing a nation did: [time, kind] with a kind of ACT or 'log:<kind>' (functions/stats-acts.js) */
function stLast(l){
  if(!Array.isArray(l))return '<span class="hint">Nothing recorded</span>';
  const k=String(l[1]||''),w=k.startsWith('log:')?ST_LAST[k.slice(4)]||k.slice(4):ST_ACT[k]?ST_ACT[k][0]:k;
  return `${esc(w)} <span class="hint">${esc(rel(l[0]))}</span>`;
}
function stTabBar(tab){
  return `<div class="stabs adst-tabs" role="tablist" aria-label="Statistics">${ST_TABS.map(([k,l])=>`<button type="button" role="tab" class="stab adst-tab${k===tab?' on':''}" id="adst-t-${k}" data-act="st-tab" data-v="${k}" aria-selected="${k===tab}" aria-controls="adst-p-${k}" tabindex="${k===tab?0:-1}">${l}</button>`).join('')}</div>`;
}

/* ── Activity ── */
function stActivity(d,R){
  const A=d.act;if(!A)return '<p class="hint">Count again to see what nations do.</p>';
  const kinds=Object.keys(ST_ACT),k=ST_ACT[ADMST.act]?ADMST.act:'build';
  const tile=x=>`<div class="adm-kpi"><b>${stN(A.d7[x]||0)}</b><span>${esc(ST_ACT[x][0].toLowerCase())} this week · ${stN(A.d1[x]||0)} today${A.nat7[x]?` · by ${stN(A.nat7[x])} ${A.nat7[x]===1?'nation':'nations'}`:''}</span></div>`;
  const recd=A.days.filter(x=>x.rec).length;
  const daysTbl=`<details class="adst-tbl"><summary>Every kind, day by day</summary><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Day</th>${kinds.map(x=>`<th class="num">${esc(ST_ACT[x][0])}</th>`).join('')}</tr></thead><tbody>${A.days.slice().reverse().map(x=>`<tr><td>${esc(stDay(x.d))}${x.rec?'':' <span class="hint">live</span>'}</td>${kinds.map(y=>`<td class="num">${stN(x[y]||0)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  /* play styles: of the nations active this week */
  const S7=A.active7,st=Object.keys(ST_STYLE).map(s=>[s,A.styles[s]||0]).sort((a,b)=>b[1]-a[1]);
  const styles=`<div class="adst-rows">${st.map(([s,v])=>stBar(`${stStyleChip(s)} <span class="hint">mostly ${esc(ST_STYLE[s][1])}</span>${(A.lead[s]||[]).length?`<span class="adst-lead">${A.lead[s].map(x=>stNatBtn(x.id,x.name)).join(', ')}</span>`:''}`,v,S7)).join('')}</div>
    ${A.styleRegs&&Object.keys(A.styleRegs).length?stFold('By region',stTbl([['Region'],...Object.keys(ST_STYLE).map(s=>[esc(ST_STYLE[s][0]),1])],Object.entries(A.styleRegs).sort((a,b)=>regName(a[0])<regName(b[0])?-1:1).map(([r,o])=>`<tr><td>${esc(regName(r))}</td>${Object.keys(ST_STYLE).map(s=>`<td class="num">${stN(o[s]||0)}</td>`).join('')}</tr>`))):''}`;
  /* buildings by kind */
  const B=Object.entries(A.builds).filter(([b])=>BUILDINGS[b]).sort((a,b)=>b[1].n-a[1].n||b[1].wk-a[1].wk),never=Object.keys(BUILDINGS).filter(b=>!(A.builds[b]&&(A.builds[b].n||A.builds[b].wk)));
  const builds=B.length?`${stTbl([['Building'],['Standing',1],['Nations with one',1],['Started this week',1],['Upgrades each',1],['At gold',1],['Tier II',1],['Tier III',1]],B.map(([b,e])=>`<tr><td>${esc(BUILDINGS[b].n)}</td><td class="num">${stN(e.n)}</td><td class="num">${stN(e.nations)}</td><td class="num">${stN(e.wk)}</td><td class="num">${e.n?stN(Math.round(e.ug/e.n*10)/10):'–'}</td><td class="num">${stN(e.gold)}</td><td class="num">${stN(e.t2)}</td><td class="num">${stN(e.t3||0)}</td></tr>`))}
    ${never.length?stFold(`Never built (${stN(never.length)})`,`<p class="hint">${never.map(b=>esc(BUILDINGS[b].n)).join(' · ')}</p>`):''}`:'<p class="hint">No buildings stand here yet.</p>';
  /* the event log's last week, by group */
  const ev=Object.entries(A.events.kinds),groups=Object.keys(ST_LOG_G).map(g=>[g,ev.filter(([kk])=>(ST_LOG[kk]?ST_LOG[kk][0]:'other')===g).sort((a,b)=>b[1][1]-a[1][1])]).filter(g=>g[1].length);
  const evTbl=groups.length?`<div class="tbl-wrap"><table class="tbl adst-evt"><thead><tr><th>What happened</th><th class="num">Last 24 hours</th><th class="num">Last 7 days</th><th class="num">Nations</th></tr></thead>${groups.map(([g,L])=>`<tbody><tr class="adst-g"><th colspan="4" scope="colgroup">${esc(ST_LOG_G[g])}</th></tr>${L.map(([kk,v])=>`<tr><td>${ST_LOG[kk]?esc(ST_LOG[kk][1].replace(/\{(a|b|fx)\}/g,'…')):`<code>${esc(kk)}</code>`}</td><td class="num">${stN(v[0])}</td><td class="num">${stN(v[1])}</td><td class="num">${stN(v[2])}</td></tr>`).join('')}</tbody>`).join('')}</table></div>`:'<p class="hint">Nothing in any nation’s event log this week.</p>';
  const latest=A.events.latest.length?`<ol class="adin-feed adst-latest">${A.events.latest.slice(0,40).map(e=>`<li class="adst-ev"><time datetime="${new Date(e.t).toISOString()}" data-tip="${esc(adminTime(e.t))}">${esc(rel(e.t))}</time><span>${stNatBtn(e.id,e.name)}${ADMST.reg?'':` <span class="hint">${esc(regName(e.reg))}</span>`}: ${stLogText(e)}</span></li>`).join('')}</ol>`:'<p class="hint">Nothing logged this week.</p>';
  const life=Object.entries(ST_LIFE).filter(([x])=>A.life[x]);
  return `<div class="adm-kpis adst-acts">${kinds.map(tile).join('')}</div>
    <p class="hint">Of the ${stN(S7)} ${S7===1?'nation':'nations'} that played this week, each took ${stN(A.perNation7)} ${A.perNation7===1?'action':'actions'} (the median). Counted from the times each record keeps: the event log keeps 60 entries and the rulings 80, so further back the busiest nations count a little low.</p>
    ${stSec('Actions each day',`The last 60 days. ${recd?`${stN(recd)} ${recd===1?'day was':'days were'} recorded the night after; the rest are counted now.`:'Each night’s count is recorded from tonight on; until then every day is counted now.'} ◆ marks a day with a development news post.`,
      `<div class="adin-chips" role="group" aria-label="Kind of action">${kinds.map(x=>`<button type="button" class="btn ghost small" data-act="st-act" data-v="${x}" aria-pressed="${x===k}">${esc(ST_ACT[x][0])}</button>`).join('')}</div>
      ${stCols(ST_ACT[k][0],'',A.days.map(x=>[stDay(x.d),x[k]||0,R[x.d]]),ST_ACT[k][1])}${daysTbl}`)}
    ${stSec('Play styles this week',`What each of the ${stN(S7)} nations active this week did most, weighed: a city counts as four hexes, a war as two hexes taken. Click a name to open the nation.`,styles)}
    ${stSec('What they build',`${stN(A.withBuildings)} ${A.withBuildings===1?'nation has':'nations have'} a building; ${stN(A.wip)} ${A.wip===1?'is':'are'} going up now, and ${stN(A.upgrades7)} ${A.upgrades7===1?'upgrade was':'upgrades were'} started this week. Upgrades run from 0 to 5 (gold).`,builds)}
    ${stSec('Events this week','From every nation’s event log: what happened to it or what it did, by kind.',evTbl)}
    ${stSec('Latest events','The newest 40 across '+(ADMST.reg?esc(regName(ADMST.reg)):'every region')+'. Click a name to open the nation.',latest)}
    ${life.length?stSec('In all','What these nations have done over their lives, from each nation’s own tally (kept since the tally began).',`<div class="adst-rows">${life.map(([x,l])=>`<div class="adst-row adsh-row"><span class="adst-l">${esc(l)}</span><span class="adst-v">${stN(A.life[x])}</span></div>`).join('')}</div>`):''}`;
}

/* ── Nations ── */
const ST_SORT=[['t','Last active'],['wk','Actions this week'],['pop','Population'],['eng','Engagement'],['dec','Edicts decided'],['founded','Newest'],['name','Name']];
function stNationsTab(d){
  const L=d.list||[],all=!ADMST.reg;if(!L.length)return '<p class="hint">No nations live here yet.</p>';
  const q=ADMST.q.trim().toLowerCase(),sk=ST_SORT.some(s=>s[0]===ADMST.sort)?ADMST.sort:'t';
  const F=L.filter(x=>(!q||String(x.name).toLowerCase().includes(q))&&(!ADMST.style||x.style===ADMST.style));
  const by={name:(a,b)=>String(a.name).localeCompare(String(b.name)),t:(a,b)=>b.t-a.t},cmp=by[sk]||((a,b)=>(b[sk]||0)-(a[sk]||0)||b.t-a.t);
  F.sort(cmp);
  const wkTip=x=>Object.entries(x.a7||{}).sort((a,b)=>b[1]-a[1]).map(([k,n])=>stActWord(k,n)).join(' · ')||'Nothing this week';
  const panel=ADMST.nat?stNatPanel():'';
  return `${panel}<p class="hint">${L.length<d.nationCount?`The ${stN(L.length)} most recently active of ${stN(d.nationCount)}`:`All ${stN(L.length)}`}${all?' across every region':''}. Click a name to see what the nation has done.</p>
    <div class="adst-pick adst-nfilt"><div class="field"><label for="st-nq">Find a nation</label><input class="input" id="st-nq" type="search" autocomplete="off" value="${esc(ADMST.q)}"></div>
      <div class="field"><label for="st-nstyle">Style this week</label><select class="input" id="st-nstyle"><option value="">Every style</option>${Object.entries(ST_STYLE).map(([s,v])=>`<option value="${s}"${s===ADMST.style?' selected':''}>${esc(v[0])}</option>`).join('')}</select></div>
      <div class="field"><label for="st-nsort">Sort by</label><select class="input" id="st-nsort">${ST_SORT.map(([s,l])=>`<option value="${s}"${s===sk?' selected':''}>${esc(l)}</option>`).join('')}</select></div></div>
    <p class="hint" role="status">${F.length===L.length?'':`${stN(F.length)} of ${stN(L.length)} shown.`}</p>
    ${F.length?`<div class="tbl-wrap"><table class="tbl adst-ntbl"><thead><tr><th>Nation</th>${all?'<th>Region</th>':''}<th>Style this week</th><th class="num">Actions this week</th><th>Last action</th><th>Last active</th><th class="num">Population</th><th class="num">Cities</th><th class="num">Hexes</th><th class="num">Buildings</th><th class="num">Edicts decided</th><th class="num">Engagement</th><th>Player</th></tr></thead><tbody>
      ${F.map(x=>`<tr${x.id===ADMST.nat?' class="on"':''}><td>${stNatBtn(x.id,x.name)}</td>${all?`<td>${esc(regName(x.reg))}</td>`:''}<td>${stStyleChip(x.style)}</td><td class="num" data-tip="${esc(wkTip(x))}">${stN(x.wk||0)}</td><td>${stLast(x.last)}</td><td>${x.t?esc(rel(x.t)):'–'}</td><td class="num">${fmtPop(Number(x.pop)||0)}</td><td class="num">${stN(x.cities)}</td><td class="num">${stN(x.claims)}</td><td class="num">${stN(x.bld||0)}</td><td class="num">${stN(x.dec)}</td><td class="num">${stN(x.eng||0)}</td>
        <td><div class="row"><button class="btn ghost small" data-act="admin-inspect" data-id="${esc(x.id)}">Inspect player</button>${(ADMST.reg||x.reg)===REG.id?`<button class="btn ghost small" data-act="visit" data-id="${esc(x.id)}">View nation</button>`:obsVisitBtn(ADMST.reg||x.reg,x.id)}</div></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">No nation matches.</p>'}`;
}
async function stNatOpen(id){
  ADMST.nat=id;ADMST.natErr='';
  if(!ADMST.natD[id]){ADMST.natBusy=id;render();
    try{ADMST.natD[id]=await adminRequest({op:'statsNation',uid:id});}catch(e){ADMST.natErr=e.message||'The nation could not be read.';}
    finally{ADMST.natBusy='';}}
  if(ADMST.tab!=='nations')ADMST.tab='nations';
  if(S.view==='admin-stats')render();
  setTimeout(()=>{const h=document.getElementById('adst-nat-h');if(h){h.focus({preventScroll:true});h.scrollIntoView({block:'start'});}},0);
}
/* one nation in full: what it did lately and over its life, its cities and buildings, its laws and stock */
function stNatPanel(){
  const id=ADMST.nat,D=ADMST.natD[id],close=`<button type="button" class="btn ghost small" data-act="st-nat-close">Close</button>`;
  if(ADMST.natBusy===id)return `<section class="adst-nat" id="adst-nat"><h3 class="h2" id="adst-nat-h" tabindex="-1">Reading the nation…</h3><p class="hint" role="status">Reading its record.</p></section>`;
  if(!D)return `<section class="adst-nat" id="adst-nat"><h3 class="h2" id="adst-nat-h" tabindex="-1">The nation could not be read</h3><p class="err" role="alert">${esc(ADMST.natErr||'Try again.')}</p>${close}</section>`;
  const now=Date.now(),wk=Object.entries(D.a7||{}).sort((a,b)=>b[1]-a[1]);
  /* the timeline: its event log, its rulings, the buildings it started and the cities it founded, newest first */
  const tl=[];
  for(const l of D.log||[])tl.push([l.t,stLogText(l),ST_LOG[l.k]?ST_LOG[l.k][0]:'other']);
  for(const r of D.rulings||[]){const is=ISSUE_BY_ID[r.id];tl.push([r.t,r.o<0?`Set aside “${is?admeText(is.t):esc(r.id)}”`:`Decided “${is?admeText(is.t):esc(r.id)}”${is&&is.o[r.o]?`: ${admeText(String(is.o[r.o].t).slice(0,120))}`:''}`,'edict']);}
  for(const c of D.cities||[]){if(c.t)tl.push([c.t,`Founded ${esc(c.nm||'a city')}`,'land']);for(const b of c.b||[])if(b.s)tl.push([b.s,`Started ${esc(BUILDINGS[b.k]?BUILDINGS[b.k].n:b.k)} in ${esc(c.nm||'a city')}${b.d>now?` <span class="hint">· done ${esc(rel(b.d))}</span>`:''}`,'build']);}
  tl.sort((a,b)=>b[0]-a[0]);
  const tlHTML=L=>`<ol class="adin-feed adst-tl">${L.map(([t,x,g])=>`<li class="adst-ev"><time datetime="${new Date(t).toISOString()}" data-tip="${esc(adminTime(t))}">${esc(rel(t))}</time><span class="adst-tg g-${g}">${x}</span></li>`).join('')}</ol>`;
  const ugDots=b=>b.ug?`<span class="adst-ug" aria-label="${b.ug} of 5 upgrades">${'●'.repeat(b.ug)}${'○'.repeat(Math.max(0,5-b.ug))}</span>`:'';
  const cities=(D.cities||[]).map(c=>`<tr><td>${esc(c.nm||'A city')}${c.cap?' <span class="hint">capital</span>':''}</td><td>${c.t?esc(fmtDate(c.t)):'–'}</td><td>${(c.b||[]).length?c.b.map(b=>`<span class="adst-b${b.d>now?' wip':''}" data-tip="${esc((BUILDINGS[b.k]?BUILDINGS[b.k].n:b.k)+(b.d>now?': going up, done '+rel(b.d):b.ug?': '+b.ug+' of 5 upgrades':'')+(b.tr>=2?', tier '+TIER_ROMAN[b.tr]:'')+(b.up?'; an upgrade is being fitted':''))}">${esc(BUILDINGS[b.k]?BUILDINGS[b.k].n:b.k)}${b.tr>=2?' '+TIER_ROMAN[b.tr]:''} ${ugDots(b)}</span>`).join(''):'<span class="hint">None</span>'}</td></tr>`);
  const T=D.tally||{},main=Object.entries(ST_LIFE).filter(([k])=>T[k]),byB=Object.entries(T).filter(([k])=>k.startsWith('build:')).map(([k,v])=>[BUILDINGS[k.slice(6)]?BUILDINGS[k.slice(6)].n:k.slice(6),v]).sort((a,b)=>b[1]-a[1]);
  const byI=Object.entries(T).filter(([k])=>/^iss:[a-z]+$/.test(k)&&!['iss:ny','iss:nb'].includes(k)&&k!=='iss:chain').map(([k,v])=>[cap1(k.slice(4)),v]).sort((a,b)=>b[1]-a[1]);
  const firsts=Object.entries(D.firsts||{}).filter(([k])=>ST_LIFE[k]||['build','claim','cities','iss','conq','spy','exp','dm','deal','games','wonder'].includes(k)).sort((a,b)=>a[1]-b[1]);
  const hist=D.hist||[],p0=hist.length?hist[0][1]:0,p1=hist.length?hist[hist.length-1][1]:0;
  const days=(D.days||[]).map(x=>[stDay(x.d),Object.keys(ST_ACT).reduce((s,k)=>s+(x[k]||0),0)]);
  const pol=(D.policies||[]).filter(k=>POLICIES[k]).map(k=>POLICIES[k][0]),stock=Object.entries(D.stock||{});
  return `<section class="adst-nat" id="adst-nat" aria-labelledby="adst-nat-h">
    <div class="adst-nat-top"><h3 class="h2" id="adst-nat-h" tabindex="-1">${esc(D.name||'A nation')}</h3>${close}</div>
    <p class="hint">${esc(regName(D.reg))} · founded ${D.founded?esc(fmtDate(D.founded)):'–'} · last saved ${D.t?esc(rel(D.t)):'–'} · ${fmtPop(D.pop||0)} people · ${stStyleChip(D.style)} this week · engagement ${admEng(D.eng)}${D.wars?` · at war with ${stN(D.wars)}`:''}${D.ally?' · in an alliance':''}</p>
    ${stRsLine(D.research)}<div class="row adst-nat-btns"><button class="btn ghost small" data-act="admin-inspect" data-id="${esc(D.id)}">Inspect player</button>${D.reg===REG.id?`<button class="btn ghost small" data-act="visit" data-id="${esc(D.id)}">View nation</button>`:obsVisitBtn(D.reg,D.id)}</div>
    <div class="adst-grid">
      <div class="adst-fig"><h3>This week</h3>${wk.length?`<div class="adst-rows">${wk.map(([k,n])=>`<div class="adst-row adsh-row"><span class="adst-l">${esc(ST_ACT[k]?ST_ACT[k][0]:k)}</span><span class="adst-v">${stN(n)}</span></div>`).join('')}</div>`:'<p class="hint">Nothing recorded this week.</p>'}
        ${hist.length>1?`<p class="hint adst-grow">Population ${fmtPop(p0)} → ${fmtPop(p1)} since ${esc(fmtDate(hist[0][0]))} ${spark(hist.map(h=>h[1]),'Population over time')}</p><p class="hint adst-grow">Prosperity ${spark(hist.map(h=>h[2]),'Prosperity over time')} · productivity ×${stN(Math.round(hist[hist.length-1][3]*100)/100)}</p>`:''}</div>
      ${stCols('Actions each day','The last 30 days, every kind together.',days,'actions')}
    </div>
    <h3 class="help-h3">What it did</h3>${tl.length?tlHTML(tl.slice(0,30))+(tl.length>30?stFold(`Older (${stN(tl.length-30)})`,tlHTML(tl.slice(30))):''):'<p class="hint">Nothing recorded.</p>'}
    <h3 class="help-h3">Cities and buildings</h3>${cities.length?stTbl([['City'],['Founded'],['Buildings (● an upgrade)']],cities):'<p class="hint">No cities.</p>'}
    <div class="adst-grid">
      <div class="adst-fig"><h3>Over its life</h3>${main.length?`<div class="adst-rows">${main.map(([k,l])=>`<div class="adst-row adsh-row"><span class="adst-l">${esc(l)}${D.firsts&&D.firsts[k]?` <span class="hint">first ${esc(fmtDate(D.firsts[k]))}</span>`:''}</span><span class="adst-v">${stN(T[k])}</span></div>`).join('')}</div>`:'<p class="hint">No tally yet.</p>'}
        ${byB.length?stFold('Buildings finished, by kind',stTbl([['Building'],['Finished',1]],byB.map(([n,v])=>`<tr><td>${esc(n)}</td><td class="num">${stN(v)}</td></tr>`))):''}
        ${byI.length?stFold('Edicts decided, by topic',stTbl([['Topic'],['Decided',1]],byI.map(([n,v])=>`<tr><td>${esc(n)}</td><td class="num">${stN(v)}</td></tr>`))):''}
        ${firsts.length?stFold('When each began',`<ul class="adm-tl">${firsts.map(([k,t])=>`<li><time>${esc(fmtDate(t))}</time>${esc(ST_LIFE[k]||k)}</li>`).join('')}</ul>`):''}</div>
      <div class="adst-fig"><h3>Laws and stock</h3><p class="hint">${pol.length?`${stN(pol.length)} ${pol.length===1?'edict':'edicts'} in force: ${pol.map(esc).join(' · ')}`:'No edict in force.'}</p>
        ${stock.length?`<p class="hint">Stock${D.stockAt?` when last saved (${esc(rel(D.stockAt))})`:''}: ${stock.map(([r,v])=>`${stN(v)} ${esc(resName(r))}`).join(' · ')}</p>`:''}</div>
    </div></section>`;
}
/* the page reads the same for a moderator (18 Dec 2026); counting from scratch, exporting and the recruiting rewards'
   controls are an admin's */
const stAdmin=()=>portalRole()==='admin';
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!portalOk('admin-stats'))return;const a=el.dataset.act;
  if(a==='st-tab'){ADMST.tab=el.dataset.v;render();setTimeout(()=>document.getElementById('adst-t-'+ADMST.tab)?.focus({preventScroll:true}),0);return;}
  if(a==='st-act'){ADMST.act=el.dataset.v;render();return;}
  if(a==='st-nat'){stNatOpen(el.dataset.id);return;}
  if(a==='st-nat-close'){const id=ADMST.nat;ADMST.nat='';render();setTimeout(()=>{const b=document.querySelector(`.adst-ntbl [data-act="st-nat"][data-id="${CSS.escape(id)}"]`);if(b)b.focus();},0);}});
document.addEventListener('keydown',e=>{const t=e.target;if(!t||!t.matches||!t.matches('.adst-tab')||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const tabs=[...document.querySelectorAll('.adst-tab')],i=tabs.indexOf(t),j=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;e.preventDefault();tabs[j].click();});
document.addEventListener('input',e=>{if(e.target.id==='st-nq'&&portalOk('admin-stats')){ADMST.q=e.target.value;render();}});
document.addEventListener('change',e=>{if(!portalOk('admin-stats'))return;if(e.target.id==='st-nsort'){ADMST.sort=e.target.value;render();}else if(e.target.id==='st-nstyle'){ADMST.style=e.target.value;render();}});
/* Export everything: the server sends the world, every region, every nation's row and the shop in one piece; the page
   adds a glossary and saves one JSON file, made for a spreadsheet or for an AI to read. */
const ST_GLOSSARY={
  about:'Edictum admin statistics export. Times are milliseconds since 1970 (UTC) unless a field is a YYYY-MM-DD day. "a1/a7/a30" are nations that saved in the last 1/7/30 days. Nations are player countries; a nation id is its player account id.',
  world:'The Statistics page for all regions (functions/stats.js summarize). more = content use, regions and social, operations (functions/stats-more.js).',
  regions:'The same page for each region, keyed by region id.',
  shop:'The Shop statistics page (functions/shop-stats.js). Money in each currency\'s smallest unit (cents). timing = how long buyers had played before their first purchase.',
  nations:'One row per nation: population (millions), founded, lastActive, decided (edicts decided in all), decided14d, daysPlayed14d, engagement (0-100), features it uses now, edictsInForce, achievements, research (the National Research Programme: ph where it stands — early (under 60 enacted edicts), vetoed, due, site, building, open, lost (its hex held by an enemy), ruined, rebuild; e enacted edicts; o site (0 university quarter, 1 coast, 2 hills); st stages built of 5; l institution 0-8; n technologies of 360; tk per track (Trade, Growth, War); tt highest complete tier per track; re/sp/bal credits earned, spent, unspent; a petition granted, ft placed, i inaugurated, lo lost since, rz ruined at; q tracks with a study under way; ch Grand Challenges; lc/lr licences taken/granted; ap/apq alliance pledges and credits; last discovery; d30 discoveries in 30 days).',
  research:'world.rs and regions.*.rs: the Research tab (functions/stats-research.js). phase/phase30 = nations by where they stand (all / active in 30 days); steps = nations that reached each step (RS_STEPS); per = nations that researched each technology, by index (labels.technologies).',
  labels:'Readable names for edict, achievement and feature ids.',
};
async function stExport(){
  if(ADMST.exp)return;ADMST.exp='Gathering every region…';render();
  try{
    const d=await adminRequest({op:'statsExport'});
    const labels={technologies:Object.fromEntries(RS.map(r=>[r.i,`${r.n} (${RS_TRACKS[r.k].n}, Tier ${r.t})`])),edicts:Object.fromEntries(Object.entries(POLICIES).map(([k,v])=>[k,v[0]])),achievements:Object.fromEntries(ACH.map(a=>[a.id,a.n])),features:Object.assign({},ST_FEAT,ST_REACH),regions:Object.fromEntries(REGIONS.map(r=>[r.id,r.name]))};
    const out=Object.assign({glossary:ST_GLOSSARY,exportedAt:new Date().toISOString()},d,{labels});
    const url=URL.createObjectURL(new Blob([JSON.stringify(out,null,1)],{type:'application/json'})),a=document.createElement('a');
    a.href=url;a.download='edictum-stats-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    ADMST.exp='';ADMST.expMsg=`Saved ${a.download}: ${stN(d.nations.length)} nations, ${stN(Object.keys(d.regions).length)} regions and the shop.`;
  }catch(e){ADMST.exp='';ADMST.expMsg='The export failed: '+(e.message||e);}
  if(S.view==='admin-stats')render();
}
function adminStatsView(){
  const reg=ADMST.reg,d=ADMST.d[reg],all=!reg,where=all?'every region':regName(reg);
  if(!d&&!ADMST.busy&&!ADMST.err)setTimeout(()=>stLoad(false),0);
  const kpi=(v,l)=>`<div class="adm-kpi"><b>${typeof v==='string'?v:stN(v)}</b><span>${l}</span></div>`;
  const sec=(t,hint,body)=>`<section class="adst-sec"><h2 class="h2">${t}</h2>${hint?`<p class="hint">${hint}</p>`:''}${body}</section>`;
  let body='';
  if(d){
    const A=d.accounts,days=d.days,hist=d.history.filter(h=>h.a1!=null),dev=d.devices||{},devAll=(dev.Desktop||0)+(dev.Mobile||0),R=stRelDays(d);
    const tab=ST_TABS.some(t=>t[0]===ADMST.tab)?ADMST.tab:'overview';
    const T={
      overview:()=>`<div class="adm-kpis">
      ${kpi(d.now15,'playing now (saved in the last 15 minutes)')}${kpi(d.a1,'active today (the last 24 hours)')}${kpi(d.a7,'active this week')}${kpi(d.a30,'active this month (30 days)')}
      ${kpi(stPc(d.a1,d.a30),'of this month’s players played today')}${kpi(d.new7,'new nations this week')}
      ${kpi(d.dec1,`edicts decided today, by ${stN(d.deciders1)} ${d.deciders1===1?'nation':'nations'}${d.deciders1?` (${stN(d.medRuled1)} each, the median)`:''}`)}${kpi(d.nations,'nations in all, dormant ones included')}
      ${all?kpi(stPc(A.new30Founded,A.new30),`of this month’s ${stN(A.new30)} new visitors founded a nation`):''}${kpi(stPc(A.registered,A.withNation),'of nations have a linked sign-in')}
    </div>
    ${sec('Day by day',(d.releases||[]).length?'◆ marks a day with a development news post.':'',`<div class="adst-grid">
      ${hist.length?stCols('Players active each day','Nations saved in the 24 hours up to midnight UTC, recorded every night'+(hist.length<7?`; the record began ${esc(stDay(hist[0].d))}`:'')+'.',hist.map(h=>[stDay(h.d),h.a1,R[h.d]]),'players'):`<figure class="adst-fig"><h3>Players active each day</h3><p class="hint">Recorded every night from now on by the Statistics workflow (jobs/stats): the first day appears after the next midnight UTC. Until then, the active counts above are today’s.</p></figure>`}
      ${stCols('Nations founded each day','Nations still in the game, by the day they were founded.',days.map(x=>[stDay(x.d),x.founded,R[x.d]]),'nations')}
      ${all?stCols('New visitors each day','Browsers that opened the game for the first time: each is given a guest account. A player signing in on a new device counts again.',days.map(x=>[stDay(x.d),x.visitors,R[x.d]]),'visitors'):''}
      ${stCols('Nations that decided an edict each day','From each nation’s latest 80 rulings, so days further back miss some of the busiest players.',days.slice(-30).map(x=>[stDay(x.d),x.rulers,R[x.d]]),'nations')}
    </div>${stReleases(d)}`)}
    ${sec('Coming back','Of the nations old enough to tell, how many were still saved that long after their founding.',`<div class="adst-rows">${d.lasting.map(x=>stBar(`Still playing ${x.d===1?'a day':x.d+' days'} after founding`,x.kept,x.of,` of ${stN(x.of)}`)).join('')}</div>
      <h3 class="help-h3">By the week they were founded</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Week from</th><th class="num">Founded</th><th class="num">Back after a day</th><th class="num">Back after a week</th><th class="num">Active in the last 7 days</th></tr></thead><tbody>
        ${d.weeks.slice().reverse().map(w=>`<tr><td>${esc(fmtDate(w.w))}</td><td class="num">${stN(w.n)}</td><td class="num">${w.d1.of?`${stPc(w.d1.kept,w.d1.of)} <span class="hint">${stN(w.d1.kept)}</span>`:'–'}</td><td class="num">${w.d7.of?`${stPc(w.d7.kept,w.d7.of)} <span class="hint">${stN(w.d7.kept)}</span>`:'–'}</td><td class="num">${w.n?`${stPc(w.a7,w.n)} <span class="hint">${stN(w.a7)}</span>`:'–'}</td></tr>`).join('')}</tbody></table></div>
      <p class="hint">Active nations have played for ${stN(Math.round(d.ageDays))} days, the median. The median population is ${fmtPop(d.pop.p50||0)}; the top tenth have ${fmtPop(d.pop.p90||0)} or more, and the largest ${fmtPop(d.pop.max||0)}.</p>`)}
    ${sec('When nations play','',stHours(d.hours))}`,
      activity:()=>stActivity(d,R),
      nations:()=>sec(all?'Every nation':`Nations in ${esc(regName(reg))}`,'',stNationsTab(d)),
      players:()=>`${sec('Onboarding funnel','From founding to a nation that has settled in, for the nations founded in the last eight weeks.',stFunnel(d))}
    ${sec('Getting started',`How many of the ${stN(d.nationCount)} nations have done each step of the tutorial, group by group.`,`<div class="adst-list">${TUT_LISTS.map(L=>`<h3>${esc(L.eb)}: ${esc(stTxt(L.t,L.k))} ${L.c?`<span class="hint">· bonus paid to ${stPc(d.lists[L.c]||0,d.nationCount)}</span>`:''}</h3>
      <div class="adst-rows">${L.tasks.map(s=>stBar(esc(stTxt(s.t,s.k)),d.tut[s.k]||0,d.nationCount)).join('')}</div>`).join('')}</div>`)}
    ${sec('Engagement','',stEngage(d))}
    ${sec('Accounts and devices','',`<div class="adst-grid">
      <div class="adst-fig"><h3>Sign-ins</h3><p class="hint">The accounts behind the ${stN(A.withNation)} nations${all?`, among ${stN(A.total)} accounts in all (${stN(A.total-A.withNation)} without a nation: visitors who never founded one, or a second device). ${stN(A.new7)} new accounts this week`:''}${A.limited?'; the first 50,000 accounts were counted':''}.</p>
        <div class="adst-rows">${stBar('Guests',A.withNation-A.registered,A.withNation)}${stBar('Registered',A.registered,A.withNation)}${stBar('Google',A.google,A.withNation)}${A.microsoft!=null?stBar('Microsoft',A.microsoft,A.withNation):''}${stBar('Email link',A.email,A.withNation)}${stBar('Discord',A.discord,A.withNation)}</div></div>
      <div class="adst-fig"><h3>Devices</h3><p class="hint">Players whose game reported from each kind of device in the last 24 hours; one playing on both counts twice.</p>
        <div class="adst-rows">${stBar('Desktop',dev.Desktop||0,devAll)}${stBar('Phone or tablet',dev.Mobile||0,devAll)}</div>
        <p class="hint" style="margin-top:14px">${stN(d.finery)} ${d.finery===1?'player owns':'players own'} cosmetics from the Shop. ${d.posts?`${stN(d.posts.week)} board posts this week, ${stN(d.posts.all)} on the ${all?'boards':'board'} in all.`:''}</p></div></div>`)}
    ${sec('Recruiting','Players who founded a nation through another player’s recruiting link, and whether they stayed.',stRecruits(d))}`,
      content:()=>`${sec('Edicts',`${stN(d.dec7)} edicts decided and ${stN(d.skip7)} set aside in the last 7 days (${stPc(d.skip7,d.dec7+d.skip7)} set aside); ${stN(d.edicts.distinct)} different edicts in the last 30 days.`,`<div class="adst-grid">
      <div class="adst-fig"><h3>Edict pace</h3><p class="hint">What the ${stN(d.active30)} nations active this month chose in Settings.</p><div class="adst-rows">${FREQS.map(([m,l])=>stBar(esc(l),d.pace[m]||0,d.active30)).join('')}</div></div>
      <div class="adst-fig"><h3>Edicts waiting</h3><p class="hint">On the desks of the ${stN(d.active7)} nations active this week. Five fill a desk (ten for the Chancery Club).</p><div class="adst-rows">${[['none','None waiting'],['some','One to four'],['full','Five or more']].map(([k,l])=>stBar(l,d.waiting[k]||0,d.active7)).join('')}</div></div></div>
      <h3 class="help-h3">Most decided in the last 30 days</h3>${stEdicts(d)}`)}
    ${sec('What nations use',`Of the ${stN(d.active30)} nations active this month.`,`<div class="adst-rows">${Object.entries(ST_FEAT).map(([k,l])=>[l,d.features[k]||0]).sort((a,b)=>b[1]-a[1]).map(([l,k])=>stBar(l,k,d.active30)).join('')}</div>`)}
    ${typeof stAccess==='function'?stAccess(d,sec):''}
    ${sec('Feature use over time','Night by night, with the days of development news marked: did players take up what was released?',stFeatHist(d,R))}
    ${d.more?sec('Content use','What players use: edicts, achievements, the daily desk and each part of the game.',stContent(d)):''}
    ${d.sk&&d.sk.nations?sec('Sackings','What players do with the officials sacking edicts put in front of them.',stSack(d)):''}
    ${d.bq&&d.bq.nations?sec('Construction queue','How nations plan their works ahead: the queue’s use, its length, members of the Chancery Club against everyone else, and what came of the works.',stQueue(d)):''}`,
      research:()=>stResearch(d),
      births:()=>stBirths(d),
      regions:()=>`${d.more?sec(all?'Regions and social':'Region and social','',stSocial(d)):''}${all?sec('Regions','Choose a region to see its figures and its nations.',stRegions(d)):''}`,
      ops:()=>d.more?sec('Operations','Save health, pages, bug reports and support.',stOps(d)):'<p class="hint">Count again to see the operations figures.</p>',
    };
    body=`${stTabBar(tab)}<div class="adst-panel" role="tabpanel" id="adst-p-${tab}" aria-labelledby="adst-t-${tab}">${T[tab]()}</div>`;
  }
  return admShell('admin-stats',`<p class="eyebrow">Admin portal</p><h1 class="display">Statistics</h1>
    <p class="lede">How players use Edictum in ${esc(where)}: counted on the server from every nation’s save and every sign-in account, and kept for ten minutes.${d?` Counted ${esc(rel(d.at))}.`:''} ${stAdmin()?`<button type="button" class="linkish" data-act="st-refresh"${ADMST.busy?' disabled':''}>${ADMST.busy?'Counting…':'Count again'}</button>`:''}</p>
    <div class="adst-pick"><div class="field"><label for="st-reg">Region</label><select class="input" id="st-reg"><option value="">All regions</option>${REGIONS.slice().sort((a,b)=>a.name<b.name?-1:1).map(r=>`<option value="${r.id}"${reg===r.id?' selected':''}>${esc(r.name)}</option>`).join('')}</select></div>${reg?`<button type="button" class="btn ghost" data-act="st-reg" data-v="">Back to all regions</button>${obsRegionBtn(reg,'btn')}`:''}${stAdmin()?`<button type="button" class="btn" data-act="st-export"${ADMST.exp?' disabled':''}>${ADMST.exp?'Exporting…':'Export everything'}</button>`:''}</div>
    ${ADMST.exp||ADMST.expMsg?`<p class="hint" role="status">${esc(ADMST.exp||ADMST.expMsg)}${ADMST.exp?'':' One JSON file with every figure, every region, every nation and the shop, with a glossary: ready for a spreadsheet or an AI to analyse.'}</p>`:''}
    ${ADMST.busy?`<p class="hint" role="status">Counting every nation${all?'':' in '+esc(regName(reg))}…</p>`:''}${ADMST.err?`<p class="err" role="alert">${esc(ADMST.err)} <button type="button" class="linkish" data-act="st-retry">Try again</button></p>`:''}${body}`);
}
function stPick(reg){ADMST.reg=REG_BY_ID[reg]?reg:'';ADMST.err='';ADIN.fun=null;ADMST.nat='';if(!ADMST.d[ADMST.reg])stLoad(false);else render();const m=document.getElementById('adm-main');if(m)m.focus({preventScroll:true});window.scrollTo(0,0);}
document.addEventListener('change',e=>{if(e.target.id==='st-reg'&&portalOk('admin-stats'))stPick(e.target.value);});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!portalOk('admin-stats'))return;const a=el.dataset.act;
  if(a==='st-reg'){stPick(el.dataset.v);return;}
  if(a==='st-refresh'&&stAdmin()){stLoad(true);return;}
  if(a==='st-export'&&stAdmin()){stExport();return;}
  if(a==='st-retry'){ADMST.err='';stLoad(false);}});

/* ───────── shop statistics ─────────
   What the Shop sells: functions/shop-stats.js counts the billing records functions/shop.js keeps from Paddle's
   notifications (sales, refunds, chargebacks, subscriptions, checkouts). Takings stay in the currency each buyer paid
   in; "at list price" adds the catalogue's euro prices for one sum that compares. */
const ADSH={d:null,busy:false,err:''};
async function shLoad(){
  if(ADSH.busy)return;ADSH.busy=true;ADSH.err='';render();
  try{ADSH.d=await adminRequest({op:'shopStats'});}
  catch(e){ADSH.err=e.message||'The shop’s figures could not be counted.';}
  finally{ADSH.busy=false;if(S.view==='admin-shop')render();}
}
/* an amount in a currency's smallest unit (cents; yen have none) */
function shMoney(v,cur){
  try{const f=new Intl.NumberFormat('en-IE',{style:'currency',currency:cur||'EUR'}),dp=f.resolvedOptions().maximumFractionDigits;return f.format((Number(v)||0)/Math.pow(10,dp));}
  catch(e){return stN((Number(v)||0)/100)+' '+(cur||'');}
}
const shSums=(o,none)=>{const e=Object.entries(o||{}).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);return e.length?e.map(([c,v])=>shMoney(v,c)).join(' · '):(none||'–');};
/* Euro and Mexican peso side by side: every amount shows in both, converted at the European Central Bank's reference
   rates the server sends (d.fx.rates, units of each currency per euro: functions/admin.js euroRates). With no rates, an
   amount shows in what it can (the euro list prices in euro, takings as paid). */
const SH_TWO=['EUR','MXN'];
const shDp=cur=>{try{return new Intl.NumberFormat('en-IE',{style:'currency',currency:cur}).resolvedOptions().maximumFractionDigits;}catch(e){return 2;}};
/* v in cur's smallest unit, in to's smallest unit; null when either has no rate */
function shTo(v,cur,to,fx){
  v=Number(v)||0;if(cur===to)return v;
  const R=(fx&&fx.rates)||{},a=cur==='EUR'?1:R[cur],b=to==='EUR'?1:R[to];
  return a>0&&b>0?Math.round(v/Math.pow(10,shDp(cur))/a*b*Math.pow(10,shDp(to))):null;
}
/* one amount as euro · peso (stacked: one under the other, for tables and tiles) */
function shTwo(v,cur,fx,stack){
  const L=[];for(const c of SH_TWO){const x=shTo(v,cur,c,fx);if(x!=null)L.push(shMoney(x,c));}
  if(!L.length)return shMoney(v,cur);
  return stack?L[0]+(L[1]?`<span class="adsh-alt">${L[1]}</span>`:''):L.join(' · ');
}
/* a sum kept per currency paid in ({EUR:999, MXN:6267}) as one euro · peso total; a currency the ECB has no rate for
   is added as paid */
function shSumTwo(o,fx,none,stack){
  const e=Object.entries(o||{}).filter(x=>x[1]);if(!e.length)return none||'–';
  if(!(fx&&fx.rates&&fx.rates.MXN>0))return shSums(o,none);
  const t={EUR:0,MXN:0},left={};
  for(const [c,v] of e){const a=shTo(v,c,'EUR',fx),b=shTo(v,c,'MXN',fx);if(a==null||b==null)left[c]=v;else{t.EUR+=a;t.MXN+=b;}}
  const n=Object.keys(left).length,both=n<e.length?(stack?`${shMoney(t.EUR,'EUR')}<span class="adsh-alt">${shMoney(t.MXN,'MXN')}</span>`:`${shMoney(t.EUR,'EUR')} · ${shMoney(t.MXN,'MXN')}`):'';
  return both+(n?`${both?' + ':''}${shSums(left)} <span class="hint">(no ECB rate)</span>`:'');
}
/* "as paid", when that says more than the two totals: more than one currency, or one that is neither euro nor peso */
const shAsPaid=o=>{const k=Object.keys(o||{}).filter(c=>o[c]);return k.length>1||(k.length===1&&!SH_TWO.includes(k[0]))?`<span class="hint adsh-paid">as paid: ${shSums(o)}</span>`:'';};
/* one payment's amount in the two currencies it was not paid in, after the amount as paid */
function shOther(v,cur,fx){const L=[];for(const c of SH_TWO)if(c!==cur){const x=shTo(v,cur,c,fx);if(x!=null)L.push(shMoney(x,c));}return L.length?` <span class="hint">≈ ${L.join(' · ')}</span>`:'';}
/* where the peso figures come from */
function shFxNote(fx){
  if(!(fx&&fx.rates&&fx.rates.MXN>0))return '<p class="hint" id="adsh-fx">The exchange rates could not be fetched, so prices show in euro and takings in the currency each buyer paid.</p>';
  let day=fx.date;try{day=new Date(fx.date+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});}catch(e){}
  return `<p class="hint" id="adsh-fx">Amounts show in euro and Mexican peso, converted at the European Central Bank’s reference rate of ${esc(day)}: <b>€1 = ${shMoney(Math.round(fx.rates.MXN*100),'MXN')}</b>${fx.stale?' (the bank could not be reached just now, so these are the last rates fetched)':''}. Takings paid in other currencies are converted the same way. Today’s rate is used for every sale, old ones too.</p>`;
}
/* the shop's funnel (functions/shop-stats.js, funnelSummary; shop idea 22): Shop, product, checkout, paid */
function shFunnel(f){
  const top=Math.max(f.view,f.drawer,f.opened,1);
  const rows=[['Opened the Shop',f.view],['Opened a product',f.drawer],['Opened a checkout',f.opened],['Paid',f.paid]];
  const left=`${stN(f.left)} checkout${f.left===1?' was':'s were'} left unpaid${f.waiting?`, and ${stN(f.waiting)} opened in the last hour may still be paid`:''}.`;
  return `<section class="adst-sec" id="adsh-funnel"><h2 class="h2">From Shop to payment (${stN(f.span)} days)</h2>
    <p class="hint">A player counts once a day for each step they reached (three days of visits by one player count three); checkouts count each one opened. ${left} ${stN(f.spot)} ${f.spot===1?'time a player':'times players'} went from another nation’s page to a pack.</p>
    <div class="adst-rows">${rows.map(([l,v])=>stBar(esc(l),v,top)).join('')}</div>
    ${f.opened?`<p class="hint">${stPc(f.paid,f.opened)} of checkouts opened were paid; ${stN(f.payers)} of the ${stN(f.openers)} ${f.openers===1?'player':'players'} who opened one paid.</p>`:''}
    <div class="adst-grid">${stCols('Shop visits each day','Players who opened the Shop, by day (UTC).',f.days.map(x=>[stDay(x.d),x.view]),'players')}
      ${stCols('Checkouts each day','Checkouts opened, by day (UTC).',f.days.map(x=>[stDay(x.d),x.opened]),'checkouts')}</div>
    ${f.products.length?`<h3 class="help-h3">By product</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Product</th><th class="num">Opened</th><th class="num">From another nation</th><th class="num">Checkouts</th><th class="num">Paid</th><th class="num">Left unpaid</th><th class="num">Opened to paid</th></tr></thead><tbody>
      ${f.products.map(p=>`<tr><td>${esc(p.name)}</td><td class="num">${stN(p.drawer)}</td><td class="num">${stN(p.spot)}</td><td class="num">${stN(p.opened)}</td><td class="num">${stN(p.paid)}</td><td class="num">${stN(p.left)}</td><td class="num">${p.drawer?stPc(p.paid,p.drawer):'–'}</td></tr>`).join('')}</tbody></table></div>`:''}
    <p class="hint">Visits and products opened are counted from 4 December 2026. A basket’s checkout counts for each product in it. Paddle sends no reminder for a checkout the game opened, so an unpaid one is not followed up.</p></section>`;
}
/* the founders' thank-you gift (November 2026): which pack each founder chose (functions/shop-stats.js, founderGiftSummary) */
function shFgift(g,nm){
  let end='';try{end=new Date(g.until-1).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});}catch(e){}
  const pk=k=>(g.packs.find(p=>p.k===k)||{}).name||k||'–';
  const hint=`Every holder of the Founder’s Package may choose one of these packs, free, ${g.open?'until':'until the end of'} ${esc(end)} (UTC). ${stN(g.chosen)} ${g.chosen===1?'has':'have'} chosen; ${stN(g.waiting)} of the ${stN(g.founders)} ${g.founders===1?'founder':'founders'} there are now ${g.open?(g.waiting===1?'has':'have')+' not chosen yet':'did not choose'}.`;
  return `<section class="adst-sec" id="adsh-fgift"><h2 class="h2">Founders’ thank-you gift</h2><p class="hint">${hint}</p>
    <div class="adm-kpis">${g.packs.map(p=>`<div class="adm-kpi"><b>${stN(p.n)}</b><span>chose the ${esc(p.name)}</span></div>`).join('')}<div class="adm-kpi"><b>${stN(g.waiting)}</b><span>${g.waiting===1?'founder':'founders'} ${g.open?'still to choose':'who did not choose'}</span></div></div>
    ${g.chosen?`<div class="adst-rows">${g.packs.map(p=>stBar(esc(p.name),p.n,g.chosen)).join('')}</div>
    <h3 class="help-h3">Who chose what</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>When</th><th>Nation</th><th class="num">Founder no.</th><th>Pack</th><th>Player</th></tr></thead><tbody>
      ${g.recent.map(r=>`<tr><td>${r.at?esc(rel(r.at)):'–'}</td><td>${nm(r.uid)}${r.founder?'':' <span class="hint">no longer a founder (refunded)</span>'}</td><td class="num">${r.fno?stN(r.fno):'–'}</td><td>${esc(pk(r.p))}</td><td><button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${esc(r.uid)}">Inspect player</button></td></tr>`).join('')}</tbody></table></div>
    ${g.chosen>g.recent.length?`<p class="hint">The latest ${stN(g.recent.length)} choices.</p>`:''}`:shlEmpty('No founder has chosen yet.','Each founder’s choice is listed here, newest first, with the pack and the founder’s number.','wait')}</section>`;
}
/* the packs admins gave for free (functions/shop-stats.js, grantSummary): never counted as sales */
function shGiven(g,nm){
  const pk=k=>(g.packs.find(p=>p.k===k)||{}).name||k||'–';
  return `<section class="adst-sec" id="adsh-given"><h2 class="h2">Packs given by admins</h2><p class="hint">Packs given for free from a player’s page in Players (Shop packs). ${stN(g.total)} ${g.total===1?'pack':'packs'} to ${stN(g.players)} ${g.players===1?'player':'players'}; none of them is in the sales above.</p>
    ${g.total?`<div class="adm-kpis">${g.packs.map(p=>`<div class="adm-kpi"><b>${stN(p.n)}</b><span>${esc(p.name)}</span></div>`).join('')}</div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>When</th><th>Nation</th><th>Pack</th><th>Given by</th><th>Reason</th><th>Player</th></tr></thead><tbody>
      ${g.recent.map(r=>`<tr><td>${r.at?esc(rel(r.at)):'–'}</td><td>${nm(r.uid)}</td><td>${esc(pk(r.p))}</td><td>${r.by===S.uid?'you':`<code>${esc(r.by.slice(0,8))}</code>`}</td><td>${esc(r.why)}</td><td><button type="button" class="btn ghost small" data-act="admin-inspect" data-id="${esc(r.uid)}">Inspect player</button></td></tr>`).join('')}</tbody></table></div>
    ${g.total>g.recent.length?`<p class="hint">The latest ${stN(g.recent.length)}.</p>`:''}`:shlEmpty('No admin has given a pack yet.','A pack given from a player’s page in Players (Shop packs) is listed here, with who gave it and why.')}</section>`;
}
function adminShopView(){
  const d=ADSH.d;
  if(!d&&!ADSH.busy&&!ADSH.err)setTimeout(shLoad,0);
  /* a section of the page: its id (adsh-…) is where its card and the bar of sections take you (game/lazy/shopstats.js) */
  const sec=(id,t,hint,b)=>`<section class="adst-sec" id="adsh-${id}"><h2 class="h2" tabindex="-1">${t}</h2>${hint?`<p class="hint">${hint}</p>`:''}${b}</section>`;
  const nm=u=>u?(d.names[u]?esc(d.names[u]):`<code>${esc(u.slice(0,8))}…</code>`):'–';
  /* the page's look is a lazy page (game/lazy/shopstats.js): only admins open it */
  const L=lzMod('shopstats');
  let body='';
  if(!L)body=lzWait('shopstats','the Shop statistics');
  else if(d){
    const C=d.club,days=d.days,cur=d.currency,fx=d.fx,subsAll=Object.values(C.status).reduce((a,b)=>a+b,0);
    const two=(v,c)=>shTwo(v,c||cur,fx,true),mx=v=>{const x=shTo(Math.round(v*100),'EUR','MXN',fx);return x==null?'':shMoney(x,'MXN');};
    const have=['takings','mix','days','products','club'].concat(d.timing&&d.timing.buyers?['timing']:[],d.funnel?['funnel']:[],d.fgift?['fgift']:[],typeof fdAdminHTML==='function'?['fdays']:[],d.given?['given']:[],['latest']);
    body=`${d.on||d.sold?'':'<p class="err" role="status">The shop is not set up in this project (no authConfig/paddle), so there is nothing to count.</p>'}
    ${L.nav(have)}
    ${L.cards(d,two)}
    ${shFxNote(fx)}
    ${sec('takings','Takings','What buyers paid, before Paddle’s fee and the sales tax it pays. Paddle charges each buyer in their own currency (it localises the price by country); the totals add those up in euro and in peso, and “as paid” lists them by currency.',d.sold?`<div class="adst-rows">
      <div class="adst-row adsh-row"><span class="adst-l">Kept</span><span class="adst-v">${shSumTwo(d.money,fx)} ${shAsPaid(d.money)}</span></div>
      <div class="adst-row adsh-row"><span class="adst-l">Given back</span><span class="adst-v">${shSumTwo(d.refundedMoney,fx,'none')} ${shAsPaid(d.refundedMoney)}</span></div></div>
      <p class="hint">${stN(d.sold1)} sold in the last 24 hours, ${stN(d.sold7)} this week, ${stN(d.sold30)} in 30 days to ${stN(d.buyers30)} ${d.buyers30===1?'player':'players'}. ${stN(d.gifts)} ${d.gifts===1?'was a gift':'were gifts'}; ${stN(d.chargebacks)} ${d.chargebacks===1?'chargeback':'chargebacks'}.</p>`
      :shlEmpty('No sales yet','The first payment Paddle reports shows here, in euro and in peso, with anything given back.'))}
    ${L.mix(d,two)}
    ${sec('days','Day by day','',days.some(x=>x.n)?`<div class="adst-grid">
      ${stCols('Purchases each day','Every payment of the last 60 days, renewals and refunded ones included, by the day it was paid (UTC).',days.map(x=>[stDay(x.d),x.n]),'purchases')}
      ${stCols('Taken each day at list price',`Euros at catalogue price, refunded payments left out${mx(1)?'; hover over a day for it in pesos':''}.`,days.map(x=>[stDay(x.d),x.list/100]),'euros',mx(1)?{h:'Pesos',f:mx}:null)}</div>`
      :shlEmpty('No purchases in the last 60 days','Each day’s purchases and takings are drawn here once there are some.','month'))}
    ${sec('products','By product','',`<div class="tbl-wrap"><table class="tbl adsh-tbl"><thead><tr><th>Product</th><th class="num">List price</th><th class="num">Paid</th><th class="num">Kept</th><th class="num">Refunded</th><th class="num">Gifts</th><th class="num">At list price</th><th>Takings</th><th class="num">Checkouts, 30 days</th><th class="num">Sold, 30 days</th></tr></thead><tbody>
      ${d.products.map(p=>`<tr><td>${esc(p.name)}</td><td class="num">${two(p.amount)}</td><td class="num">${stN(p.sold)}</td><td class="num">${stN(p.kept)}</td><td class="num">${stN(p.refunded)}</td><td class="num">${stN(p.gifts)}</td><td class="num">${p.list?two(p.list):'–'}</td><td>${shSumTwo(p.money,fx,'–',true)}${shAsPaid(p.money)}</td><td class="num">${stN(p.opened30)}</td><td class="num">${stN(p.paid30)}</td></tr>`).join('')}</tbody></table></div>
      <p class="hint">A Club subscription counts once per paid month or year: renewals are purchases too.</p>`)}
    ${sec('club','The Chancery Club',`${stN(C.members)} ${C.members===1?'member':'members'} with a live subscription; ${stN(C.canceling)} of them cancelled, ending with the paid period.`,`${L.health(d)}${L.cohorts(d)}`)}
    ${d.timing&&d.timing.buyers?sec('timing','Who buys, and when',`${stN(d.timing.buyers)} buyers. They first paid after ${stN(Math.round(d.timing.medianDays))} days of play, the median, having decided ${stN(d.timing.medianDecided)} edicts by now (the median). ${subsAll?`Club churn: ${stPc(C.status.canceled||0,subsAll)} of subscriptions ever started have ended.`:''}`,`<div class="adst-grid"><div class="adst-fig"><h3>Time to first purchase</h3><div class="adst-rows">${Object.entries(d.timing.bands).map(([k,v])=>stBar(esc(cap1(k)),v,d.timing.buyers)).join('')}</div></div>
      <div class="adst-fig"><h3>First thing bought</h3><div class="adst-rows">${Object.entries(d.timing.firstProduct).sort((a,b)=>b[1]-a[1]).map(([k,v])=>stBar(esc((d.products.find(p=>p.k===k)||{}).name||k||'–'),v,d.timing.buyers)).join('')}</div></div></div>
      <h3 class="help-h3">Checkout to payment, by product (30 days)</h3><div class="adst-rows">${d.products.filter(p=>p.opened30).map(p=>stBar(esc(p.name),p.paid30,p.opened30,` paid of ${stN(p.opened30)} checkouts`)).join('')||'<p class="hint">No checkouts opened in the last 30 days.</p>'}</div>`):''}
    ${d.funnel?shFunnel(d.funnel):''}
    ${d.fgift?shFgift(d.fgift,nm):''}
    ${typeof fdAdminHTML==='function'?fdAdminHTML(nm):''}
    ${d.given?shGiven(d.given,nm):''}
    ${sec('latest','Latest purchases','The 30 most recent payments.',d.recent.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>When</th><th>Product</th><th>Nation</th><th>Paid</th><th>State</th><th>Player</th></tr></thead><tbody>
      ${d.recent.map(r=>`<tr><td>${r.paid?esc(rel(r.paid)):'–'}</td><td>${esc(Array.isArray(r.products)?'Basket: '+r.products.map(k=>(d.products.find(p=>p.k===k)||{}).name||k).join(' + '):(d.products.find(p=>p.k===r.product)||{}).name||r.product||'Unknown price')}${r.renewal?' <span class="hint">renewal</span>':''}</td><td>${nm(r.uid)}${r.gift?` <span class="hint">gift from ${nm(r.payer)}</span>`:''}</td><td>${r.cur?shMoney(r.total,r.cur)+shOther(r.total,r.cur,fx):'–'}</td><td>${r.refund==='refunded'?'Refunded':r.refund==='pending'?'Refund waiting':r.refund==='rejected'?'Refund refused':'Kept'}</td><td>${r.uid?`<button class="btn ghost small" data-act="admin-inspect" data-id="${esc(r.uid)}">Inspect player</button>`:''}</td></tr>`).join('')}</tbody></table></div>`:shlEmpty('No purchases yet','Each payment Paddle reports is listed here as it comes in, with its nation and what became of it.'))}`;
  }
  /* the first count: grey shapes where the figures will be (idea 34) */
  else if(!ADSH.err)body=L.skeleton();
  return admShell('admin-shop',`<p class="eyebrow">Admin portal</p><h1 class="display">Shop statistics</h1>
    <p class="lede">What the Bureau of National Finery has sold${d&&d.env?` (Paddle ${esc(d.env)})`:''}: counted from the payments, refunds and subscriptions Paddle reported.${d?` Counted ${esc(rel(d.at))}.`:''} <button type="button" class="linkish" data-act="sh-refresh"${ADSH.busy?' disabled':''}>${ADSH.busy?'Counting…':'Count again'}</button></p>
    ${ADSH.busy?'<p class="hint" role="status">Counting the shop’s records…</p>':''}${ADSH.err?`<p class="err" role="alert">${esc(ADSH.err)} <button type="button" class="linkish" data-act="sh-refresh">Try again</button></p>`:''}${body}`);
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="sh-refresh"]');if(el&&S.isOwner)shLoad();});

/* ───────── admin insights: the onboarding funnel, release markers, feature use, engagement, recruiting, the Live
   feed, the watchlist and staff alerts ─────────
   Statistics gains the funnel from founding to a nation that has settled in (functions/stats.js FUNNEL: a row per
   week's new nations, and who is stuck at each step), release markers on its day charts (a development news post that
   day), feature use night by night (jobs/stats records it), engagement and recruiting. Player search shows each
   player's engagement score (written whenever the statistics are counted, and every night) and sorts by it. The Live
   feed lists what players did lately (functions/feed.js); Watchlist & alerts keeps the players the staff follow and the
   alerts the alerts job files every fifteen minutes (functions/alerts.js), whose unseen count shows in the admin menu.
   CSS prefix adin-. */
const ADIN={fun:null,feat:'trade'};
const ST_FUN={settled:'Settled a capital',ruled:'Decided a first edict',land:'Claimed land',build:'Started a building',ruled3:'Decided three edicts',ruled5:'Decided five edicts',back:'Came back a day later',cities:'Founded a second city',charter:'Finished the charter',registered:'Linked a sign-in'};
const adinDay=t=>new Date(t).toISOString().slice(0,10);
/* development news by UTC day, for the charts' release markers */
function stRelDays(d){const m={};for(const r of d.releases||[]){const k=adinDay(r.t);(m[k]=m[k]||[]).push(r.ti||'A release');}return m;}
function stReleases(d){
  const L=(d.releases||[]).slice().sort((a,b)=>b.t-a.t);if(!L.length)return '';
  return `<details class="adst-tbl adin-rels"><summary>${L.length} ${L.length===1?'release':'releases'} marked on the charts (◆)</summary><ul class="adm-tl">${L.map(r=>`<li><time>${esc(fmtDate(r.t))}</time>${esc(r.ti||'A release')}${r.tg?` <span class="hint">${esc(r.tg)}</span>`:''}</li>`).join('')}</ul></details>`;
}
/* the engagement score as a badge: [score, days, rulings, uses, social] (functions/stats.js, engagement) */
function admEng(e){
  if(!Array.isArray(e))return '<span class="hint">–</span>';
  const tip=`Engagement ${e[0]} of 100: played ${e[1]} of the last 14 days · ${e[2]} ${e[2]===1?'edict':'edicts'} decided in them · uses ${e[3]} parts of the game · ${e[4]} with other nations`;
  return `<span class="adin-eng ${e[0]>=60?'hi':e[0]>=30?'mid':'lo'}" data-tip="${esc(tip)}" aria-label="${esc(tip)}">${e[0]}</span>`;
}
/* ── the onboarding funnel ── */
function adinFunnel(F){
  const W=[];for(let w=7;w>=0;w--){const a=F.from+w*7*DAY;W.push({w:String(a),a,L:F.nations.filter(x=>x[3]>=a&&x[3]<a+7*DAY)});}
  return [{w:'all',a:F.from,L:F.nations}].concat(W);
}
const adinFirstGap=(m,n=7)=>{for(let i=0;i<n;i++)if(!(m&(1<<i)))return i;return n;};
/* the page a nation's player last left from (functions/stats.js lpv; game: lpvKey), in words */
const ADIN_LEFT={'issues:edict':'An edict, open','issues:result':'An edict’s result','issues':'Edicts, the list'};
function adinPage(k){if(ADIN_LEFT[k])return ADIN_LEFT[k];let l='';try{l=navLabel(k);}catch(e){}return l||k.charAt(0).toUpperCase()+k.slice(1);}
/* where the new players who have not been back for a day were when they left (lpv, kept since 6 December 2026) */
function adinLeft(F,S_){
  const gone=F.nations.filter(x=>x[6]&&x[4]&&Date.now()-x[4]>DAY);if(!gone.length)return '';
  const r1=1<<S_.indexOf('ruled'),by=new Map();for(const x of gone){const L=by.get(x[6])||[];L.push(x);by.set(x[6],L);}
  const L=[...by.entries()].sort((a,b)=>b[1].length-a[1].length).slice(0,15);
  return `<details class="adst-tbl adin-left"><summary>Where they were when they left: ${stN(gone.length)} ${gone.length===1?'nation':'nations'} not back for a day</summary>
    <p class="hint">The page each new player had open when they last put the game away or closed it, for the nations founded since 6 December that have not been played for a day (kept in their first week only).</p>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Page</th><th class="num">Nations</th><th class="num">Share</th><th class="num">Never decided an edict</th></tr></thead><tbody>
    ${L.map(([k,X])=>`<tr><td>${esc(adinPage(k))}</td><td class="num">${stN(X.length)}</td><td class="num">${stPc(X.length,gone.length)}</td><td class="num">${r1>0?stN(X.filter(x=>!(x[5]&r1)).length):'–'}</td></tr>`).join('')}</tbody></table></div></details>`;
}
function stFunnel(d){
  const F=d.funnel;if(!F||!F.nations.length)return '<p class="hint">No nations founded in the last eight weeks.</p>';
  const S_=F.steps,rows=adinFunnel(F),all=rows[0].L;
  /* the step where the most of those who got that far stopped */
  let worst=null;
  S_.forEach((k,i)=>{const prev=all.filter(x=>(x[5]&((1<<i)-1))===((1<<i)-1)),go=prev.filter(x=>x[5]&(1<<i));if(prev.length>=5){const drop=1-go.length/prev.length;if(!worst||drop>worst.drop)worst={k,drop,of:prev.length};}});
  const cell=(R,i)=>{const n=R.L.length,k=R.L.filter(x=>x[5]&(1<<i)).length,stuck=R.L.filter(x=>adinFirstGap(x[5],S_.length)===i).length,p=n?k/n*100:0,on=ADIN.fun&&ADIN.fun.w===R.w&&ADIN.fun.s===i;
    if(!n)return '<td class="num hint">–</td>';
    return `<td class="num adin-fc${on?' on':''}" style="background:color-mix(in srgb,var(--accent) ${Math.round(p*.32)}%,transparent)"><button type="button" class="linkish${on?' on':''}" data-act="st-fun" data-w="${R.w}" data-s="${i}" aria-pressed="${on}" data-tip="${esc(`${k} of ${n} ${ST_FUN[S_[i]].toLowerCase()}; ${stuck} stopped just before it`)}">${Math.round(p)}%</button><span class="hint">${stuck} stuck</span></td>`;};
  const sel=ADIN.fun&&rows.find(R=>R.w===ADIN.fun.w),pick=sel?sel.L.filter(x=>adinFirstGap(x[5],S_.length)===ADIN.fun.s).sort((a,b)=>b[4]-a[4]):null;
  return `<p class="hint">Each row is the nations founded that week; each cell, how many of them have done the step (as their records show it now). A nation is <b>stuck</b> at the first step it has not done. Choose a cell to see who is stuck there.${worst?` The biggest drop: of the ${stN(worst.of)} who got as far, ${stPc(Math.round(worst.drop*worst.of),worst.of)} stopped before “${esc(ST_FUN[worst.k])}”.`:''}${F.total>F.nations.length?` Only the ${stN(F.nations.length)} newest of ${stN(F.total)} are counted.`:''}</p>
    <div class="tbl-wrap"><table class="tbl adin-fun"><thead><tr><th>Founded</th><th class="num">Nations</th>${S_.map(k=>`<th class="num">${esc(ST_FUN[k])}</th>`).join('')}</tr></thead><tbody>
    ${rows.map(R=>`<tr${R.w==='all'?' class="adin-all"':''}><td>${R.w==='all'?'<b>All eight weeks</b>':'Week of '+esc(fmtDate(R.a))}</td><td class="num">${stN(R.L.length)}</td>${S_.map((k,i)=>cell(R,i)).join('')}</tr>`).join('')}</tbody></table></div>
    ${pick?`<div class="adin-stuck" id="adin-stuck"><h3 class="help-h3">${esc(sel.w==='all'?'Founded in the last eight weeks':'Founded the week of '+fmtDate(sel.a))}, stuck before “${esc(ST_FUN[S_[ADIN.fun.s]])}” <span class="hint">· ${stN(pick.length)}</span> <button type="button" class="linkish" data-act="st-fun-close">Close</button></h3>
      ${pick.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nation</th><th>Region</th><th>Founded</th><th>Last active</th><th>Steps done</th><th>Player</th></tr></thead><tbody>${pick.slice(0,200).map(x=>`<tr><td>${esc(x[1])}</td><td>${esc(regName(x[2]))}</td><td>${esc(rel(x[3]))}</td><td>${x[4]?esc(rel(x[4])):'–'}</td><td><span class="adin-steps">${S_.map((k,i)=>`<i class="${x[5]&(1<<i)?'y':''}" data-tip="${esc(ST_FUN[k])}${x[5]&(1<<i)?': done':': not yet'}"></i>`).join('')}</span></td><td><div class="row"><button class="btn ghost small" data-act="admin-inspect" data-id="${esc(x[0])}">Inspect player</button>${x[2]===REG.id?`<button class="btn ghost small" data-act="visit" data-id="${esc(x[0])}">View nation</button>`:obsVisitBtn(x[2],x[0])}</div></td></tr>`).join('')}</tbody></table></div>${pick.length>200?`<p class="hint">The 200 most recently active of ${stN(pick.length)}.</p>`:''}`:'<p class="hint">No one is stuck here.</p>'}</div>`:''}${adinLeft(F,S_)}`;
}
/* ── feature use night by night (statsDays feat/act30) ── */
function stFeatHist(d,R){
  const H=d.history.filter(h=>h.feat&&h.act30);
  if(H.length<2)return `<p class="hint">Recorded every night from now on by the Statistics workflow: the chart starts once two nights are recorded${H.length?` (the first was ${esc(stDay(H[0].d))})`:''}. Until then, “What nations use” above shows today’s figures.</p>`;
  const k=ST_FEAT[ADIN.feat]?ADIN.feat:'trade',share=(h,f)=>h&&h.act30?Math.round((h.feat[f]||0)/h.act30*1000)/10:null,last=H[H.length-1],ago=n=>H.length>n?H[H.length-1-n]:null;
  const ch=v=>v==null?'–':`${v>0?'+':''}${stN(v)}`;
  return `<div class="adst-pick"><div class="field"><label for="st-feat">Part of the game</label><select class="input" id="st-feat">${Object.entries(ST_FEAT).map(([f,l])=>`<option value="${f}"${f===k?' selected':''}>${esc(l)}</option>`).join('')}</select></div></div>
    ${stCols(ST_FEAT[k],'Of the players active in the 30 days before each night, the share whose nation did this. ◆ marks a day with a development news post.',H.map(h=>[stDay(h.d),share(h,k),R[h.d]]),'per cent')}
    <details class="adst-tbl"><summary>Every part, now and before</summary><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Part of the game</th><th class="num">Last night</th><th class="num">Change in a week</th><th class="num">Change in 30 days</th></tr></thead><tbody>
    ${Object.entries(ST_FEAT).map(([f,l])=>{const a=share(last,f),w=ago(7),m=ago(30);return `<tr><td>${esc(l)}</td><td class="num">${a==null?'–':stN(a)+'%'}</td><td class="num">${w?ch(Math.round((a-share(w,f))*10)/10):'–'}</td><td class="num">${m?ch(Math.round((a-share(m,f))*10)/10):'–'}</td></tr>`;}).join('')}</tbody></table></div></details>`;
}
/* ── engagement ── */
function stEngage(d){
  const E=d.eng;if(!E)return '';
  const B=['Low (under 25)','Some (25 to 49)','Good (50 to 74)','High (75 and over)'];
  return `<div class="adst-grid"><div class="adst-fig"><h3>How engaged</h3><p class="hint">This month’s ${stN(d.active30)} players by their engagement score (the median is ${stN(E.median)}). The score adds the days of the last fortnight they played (up to 40), the edicts they decided in it (25), the parts of the game they use (15) and those that involve other nations (20).</p>
      <div class="adst-rows">${B.map((l,i)=>stBar(l,E.bands[i]||0,d.active30)).join('')}</div></div>
    <div class="adst-fig"><h3>The most engaged</h3>${E.top.length?`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nation</th><th>Region</th><th class="num">Score</th><th></th></tr></thead><tbody>${E.top.map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(regName(x.reg))}</td><td class="num">${admEng(x.eng)}</td><td><button class="btn ghost small" data-act="admin-inspect" data-id="${esc(x.id)}">Inspect</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">No one played this month.</p>'}</div></div>`;
}
/* ── recruiting ── */
function stRecruits(d){
  const R=d.recruits;if(!R)return stRcAdmin();
  if(!R.n&&!R.opens&&!R.founded&&!R.held)return '<p class="hint">No nation here was founded through a recruiting link yet (Region › Invite).</p>'+stRcAdmin();
  return `${R.opens||R.founded?`<p class="hint">Recruiting links were opened by ${stN(R.opens||0)} ${R.opens===1?'account':'accounts'} (counted since 15 November 2026), and ${stN(R.founded||0)} ${R.founded===1?'nation was':'nations were'} founded through one, guests included. Only those that link a sign-in account count as recruits below.</p>`:''}<p class="hint">${stN(R.n)} ${R.n===1?'nation was':'nations were'} founded through the recruiting links of ${stN(R.recruiters)} ${R.recruiters===1?'player':'players'}. A week after founding, ${R.of?`${stPc(R.kept,R.of)} of them were still playing (${stN(R.kept)} of ${stN(R.of)} old enough to tell)`:'none is old enough to tell yet'}, against ${R.others.of?`${stPc(R.others.kept,R.others.of)} of everyone else`:'– for everyone else'}.</p>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Recruiter</th><th>Region</th><th class="num" title="Accounts that opened the link (counted since 15 November 2026)">Opened</th><th class="num" title="Founded a nation through it, guests too">Founded</th><th class="num" title="Linked a sign-in account: recruits, paid">Recruits</th><th class="num">Still playing after a week</th><th class="num">Active this week</th><th>Latest</th><th></th></tr></thead><tbody>
    ${R.list.map(p=>`<tr><td>${p.name?esc(p.name):'<span class="hint">No nation now</span>'}</td><td>${p.reg?esc(regName(p.reg)):'–'}</td><td class="num">${stN(p.o||0)}</td><td class="num">${stN(p.f||0)}</td><td class="num">${stN(p.n)}</td><td class="num">${p.of?`${stPc(p.kept,p.of)} <span class="hint">${stN(p.kept)} of ${stN(p.of)}</span>`:'–'}</td><td class="num">${stN(p.a7)}</td><td>${p.last?esc(rel(p.last)):'–'}</td><td><button class="btn ghost small" data-act="admin-inspect" data-id="${esc(p.r)}">Inspect</button></td></tr>`).join('')}</tbody></table></div>${R.held?`<p class="hint">${stN(R.held)} more ${R.held===1?'is':'are'} held for a staff check (below), and not counted above.</p>`:''}${stRcChannels(R)}${stRcAdmin()}`;
}
/* the channels the links came through (the share buttons; recruitTrail.v), and what became of their visitors */
const ST_RC_VIA={fb:'Facebook',x:'X',md:'Mastodon',wa:'WhatsApp',bs:'Bluesky',tg:'Telegram',rd:'Reddit',li:'LinkedIn',em:'Email',cp:'Copied link',sh:'Share sheet',qr:'Card’s QR code',mo:'Moment card','':'Link without a channel'};
function stRcChannels(R){
  const C=Array.isArray(R.channels)?R.channels:[];if(!C.length)return '';
  return `<h4 class="help-h3">By channel</h4><p class="hint">Where the visitors came from, by the share button they followed (counted since 27 November 2026; older links and links copied by hand have no channel).</p>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Channel</th><th class="num">Opened</th><th class="num">Founded</th><th class="num">Recruits</th><th class="num">Still playing after a week</th></tr></thead><tbody>
    ${C.map(c=>`<tr><td>${esc(ST_RC_VIA[c.v]||c.v)}</td><td class="num">${stN(c.o||0)}</td><td class="num">${stN(c.f||0)}</td><td class="num">${stN(c.n||0)}</td><td class="num">${c.of?`${stPc(c.kept,c.of)} <span class="hint">${stN(c.kept)} of ${stN(c.of)}</span>`:'–'}</td></tr>`).join('')}</tbody></table></div>`;
}
/* claims held for a check (the same address or device as the recruiter), and the double-rewards weekend
   (functions/recruit.js: recruitHeld, recruitRule, rcEvent) */
const ADRC={at:0,busy:false,held:null,ev:null,msg:'',err:''};
function stRcLoad(force){
  if(ADRC.busy||!force&&ADRC.at&&Date.now()-ADRC.at<60e3)return;ADRC.busy=true;ADRC.at=Date.now();
  adminRequest({op:'recruitHeld'}).then(r=>{ADRC.busy=false;ADRC.held=Array.isArray(r&&r.held)?r.held:[];ADRC.ev=r&&r.ev||null;ADRC.err='';render();},e=>{ADRC.busy=false;ADRC.err=e.message||'The list could not be read.';render();});
}
function stRcAdmin(){
  if(!stAdmin())return '';
  stRcLoad(false);const H=ADRC.held,ev=ADRC.ev&&ADRC.ev.until>Date.now()?ADRC.ev:null;
  const held=H==null?`<p class="hint">${ADRC.err?esc(ADRC.err):'Reading the claims held for a check…'}</p>`:!H.length?'<p class="hint">No claim is waiting for a check.</p>'
    :`<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Recruit</th><th>Recruited by</th><th>Why</th><th>Filed</th><th></th></tr></thead><tbody>${H.map(x=>`<tr><td>${x.name?esc(x.name):'<span class="hint">No nation now</span>'}${x.reg?` <span class="hint">${esc(regName(x.reg))}</span>`:''}</td><td>${x.rname?esc(x.rname):'<span class="hint">No nation now</span>'}</td><td>${x.h==='dev'?'Same device':'Same address'}</td><td>${x.t?esc(rel(x.t)):'–'}</td>
      <td><div class="row"><button class="btn small" data-act="st-rc-rule" data-id="${esc(x.id)}" data-ok="1"${ADRC.busy?' disabled':''}>Release</button><button class="btn ghost small" data-act="st-rc-rule" data-id="${esc(x.id)}" data-ok="0"${ADRC.busy?' disabled':''}>Refuse</button><button class="btn ghost small" data-act="admin-inspect" data-id="${esc(x.id)}">Inspect</button></div></td></tr>`).join('')}</tbody></table></div>`;
  return `<h4 class="help-h3">Held for a check</h4><p class="hint">A claim from the address the recruiter last played from, or from a browser that has played as the recruiter, pays neither side until it is released here. Families, schools and offices share addresses: look at both players first (Inspect). Refused, it never pays.</p>${held}
    <h4 class="help-h3">Double-rewards weekend</h4><p class="hint">While it runs, the founding gift of every recruit filed and every step reached pays both sides twice (materials and land credits). Every game shows it on the Invite tab and the invitation.</p>
    ${ev?`<p><b>Running until ${esc(adminTime(ev.until))}.</b></p><div class="row"><button class="btn ghost small" data-act="st-rc-ev" data-h="0">End it now</button></div>`:`<div class="row"><button class="btn small" data-act="st-rc-ev" data-h="48">Start for 48 hours</button><button class="btn ghost small" data-act="st-rc-ev" data-h="72">72 hours</button><button class="btn ghost small" data-act="st-rc-ev" data-h="24">24 hours</button></div>`}
    ${ADRC.msg?`<p class="hint" aria-live="polite">${esc(ADRC.msg)}</p>`:''}`;
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="st-rc-rule"],[data-act="st-rc-ev"]');if(!el||!S.isOwner||ADRC.busy)return;
  if(el.dataset.act==='st-rc-rule'){const ok=el.dataset.ok==='1',x=(ADRC.held||[]).find(h=>h.id===el.dataset.id);if(!x)return;
    if(!confirm(ok?`Release ${x.name||'this recruit'}’s claim? Both sides are then paid.`:`Refuse ${x.name||'this recruit'}’s claim? Neither side is ever paid for it.`))return;
    ADRC.busy=true;ADRC.msg='';render();adminRequest({op:'recruitRule',uid:x.id,ok}).then(()=>{ADRC.busy=false;ADRC.msg=ok?'Released: both games collect the next time they are open.':'Refused.';stRcLoad(true);},e2=>{ADRC.busy=false;ADRC.msg='That did not work: '+(e2.message||'unknown error');render();});return;}
  const h=Number(el.dataset.h);if(!(h>=0&&h<=96))return;if(h&&!confirm(`Start a double-rewards weekend for ${h} hours, from now?`))return;
  ADRC.busy=true;ADRC.msg='';render();adminRequest({op:'rcEvent',hours:h}).then(r=>{ADRC.busy=false;ADRC.ev=r&&r.ev||null;ADRC.msg=h?`Started: double rewards for ${h} hours.`:'Ended.';render();},e2=>{ADRC.busy=false;ADRC.msg='That did not work: '+(e2.message||'unknown error');render();});});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!portalOk('admin-stats'))return;const a=el.dataset.act;
  if(a==='st-fun'){const w=el.dataset.w,s=+el.dataset.s;ADIN.fun=ADIN.fun&&ADIN.fun.w===w&&ADIN.fun.s===s?null:{w,s};render();if(ADIN.fun)setTimeout(()=>{const x=document.getElementById('adin-stuck');if(x)x.scrollIntoView({block:'nearest'});},0);return;}
  if(a==='st-fun-close'){ADIN.fun=null;render();}});
document.addEventListener('change',e=>{if(e.target.id==='st-feat'&&portalOk('admin-stats')){ADIN.feat=e.target.value;render();}});

/* ── the player page: the watchlist ── */
function adminWatch(p){
  const w=p.watch,busy=ADMX.watchBusy;
  const msg=ADMX.watchMsg?`<p class="hint" aria-live="polite">${esc(ADMX.watchMsg)}</p>`:'';
  if(w)return `<p>On the watchlist since ${esc(adminTime(w.at))}${w.by?`, added by <code>${esc(w.by.slice(0,8))}…</code>`:''}: ${esc(w.why)}</p>
    <div class="row"><button class="btn ghost small" data-act="adin-watch" data-v="remove" data-id="${esc(p.uid)}"${busy?' disabled':''}>${busy?'Saving…':'Take off the watchlist'}</button><button class="btn ghost small" data-act="adm-tab" data-v="admin-watch">Open the watchlist</button></div>${msg}`;
  return `<div class="field"><label for="admin-watch-why">Why (staff only)</label><input class="input" id="admin-watch-why" data-id="${esc(p.uid)}" maxlength="200" value="${esc(ADMX.watchFor===p.uid?ADMX.watchWhy:'')}" placeholder="For example: second account of a banned player?"></div>
    <button class="btn ghost small" data-act="adin-watch" data-v="add" data-id="${esc(p.uid)}"${busy?' disabled':''}>${busy?'Saving…':'Add to the watchlist'}</button>${msg}`;
}
async function adminWatchSet(uid,action){
  const p=ADMX.player;if(!p||p.uid!==uid||ADMX.watchBusy)return;
  const why=ADMX.watchFor===uid?ADMX.watchWhy.trim():'';
  if(action==='add'&&!why){ADMX.watchMsg='Write why you are watching this player first.';render();document.getElementById('admin-watch-why')?.focus();return;}
  ADMX.watchBusy=true;ADMX.watchMsg='';render();
  try{const r=await adminRequest({op:'watch',action,uid,why});p.watch=r.watch;ADMX.watchWhy='';ADMX.watchMsg=action==='add'?'Added to the watchlist.':'Taken off the watchlist.';AW.d=null;}
  catch(e){ADMX.watchMsg='That did not work: '+(e.message||e.code||'unknown error');}
  finally{ADMX.watchBusy=false;render();}
}
document.addEventListener('input',e=>{if(e.target.id==='admin-watch-why'){ADMX.watchWhy=e.target.value;ADMX.watchFor=e.target.dataset.id;}});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="adin-watch"]');if(el&&S.isOwner)adminWatchSet(el.dataset.id,el.dataset.v);});

/* ── the Live feed ── */
const AF={span:'h6',reg:'',groups:[],d:null,busy:false,err:'',auto:true,timer:0};
const AF_GROUPS=[['found','Foundings'],['war','War and peace'],['dip','Diplomacy and trade'],['board','Board posts'],['shop','Purchases'],['recruit','Recruits'],['mod','Reports, help and staff']];
const AF_SPANS=[['h1','The last hour'],['h6','The last 6 hours'],['d1','The last 24 hours'],['d7','The last 7 days']];
const AF_ICON={found:'🏛️',war:'⚔️',conq:'🏴',peace:'🕊️',cede:'🗺️',trade:'🤝',shared:'📜',aladmit:'🛡️',alremove:'🚪',buy:'💰',report:'🚩',ticket:'❓',ticketr:'❓',bug:'🐞',admin:'🔧',topic:'📌',reply:'💬',post:'💬',comment:'📰',recruit:'🎟️'};
async function afLoad(refresh){
  if(AF.busy)return;AF.busy=true;AF.err='';if(!refresh)render();
  try{AF.d=await adminRequest({op:'feed',span:AF.span,reg:AF.reg,groups:AF.groups,refresh:!!refresh});}
  catch(e){AF.err=e.message||'The feed could not be loaded.';}
  finally{AF.busy=false;if(S.view==='admin-feed')render();afTick();}
}
/* refreshes itself every minute while the page is open, the tab in front and auto-refresh on */
function afTick(){clearTimeout(AF.timer);if(S.view!=='admin-feed'||!AF.auto)return;AF.timer=setTimeout(()=>{if(S.view==='admin-feed'&&AF.auto&&!document.hidden)afLoad(true);else afTick();},60000);}
/* one event in words: names are buttons that open the player page */
function afWho(uid,name){return uid?`<button type="button" class="linkish" data-act="admin-inspect" data-id="${esc(uid)}">${esc(name||'a player '+uid.slice(0,6))}</button>`:esc(name||'Someone');}
function afLine(e){
  const N=afWho(e.uid,e.name),T=afWho(e.to,e.toName),q=x=>x?` “${esc(x)}”`:'',board=e.reg?`the ${esc(cbRegName(e.reg))} Community Board`:'a Community Board';
  switch(e.k){
    case 'found':return `${N} was founded${e.reg?' in '+esc(regName(e.reg)):''}`;
    case 'war':return `${N} declared war on ${T}`;case 'conq':return `${N} seized a hex of ${T}’s land`;case 'peace':return `${N} made peace with ${T}`;
    case 'cede':return `${N} ceded a border hex to ${T}`;case 'trade':return `${N} signed a trade deal with ${T}`;case 'shared':return `${N} raised a matter with ${T}`;
    case 'aladmit':return `${N} admitted ${T} to its alliance`;case 'alremove':return `${N} removed ${T} from its alliance`;
    case 'buy':return e.gift&&e.to?`${N} was given ${esc(ADM_PRODUCT[e.x]||e.x||'something')} by ${T}`:`${N} bought ${esc(ADM_PRODUCT[e.x]||e.x||'something')}`;
    case 'report':return `${N} was reported for ${esc(e.x||'something')}${e.by?' by '+afWho(e.by,e.byName):''}`;
    case 'ticket':return `${N} asked for help${e.x?': '+esc(e.x):''}`;case 'ticketr':return `${N} wrote back on a help query${q(e.x)}`;case 'bug':return `${N} reported a bug${q(e.x)}`;
    case 'admin':{/* the audit log also keeps a player's own step (a forced rename done), and staff actions on a region */
      if(e.by&&e.by===e.uid)return `${N}: ${esc(e.x)}`;
      const on=REG_BY_ID[e.uid]?esc(regName(e.uid)):e.uid&&e.uid!=='alerts'?N:'';
      return `Staff${e.by?' ('+afWho(e.by,e.byName)+')':''}: ${esc(e.x)}${on?' · '+on:''}`;}
    case 'topic':return `${N} started a topic on ${board}${q(e.x)}`;case 'reply':return `${N} replied on ${board}${q(e.x)}`;
    case 'post':return `${N} wrote on the ${esc(regName(e.reg))} board${q(e.x)}`;case 'comment':return `${N} commented on development news${q(e.x)}`;
    case 'recruit':return `${N} was founded through ${T}’s recruiting link${e.h==='ip'||e.h==='dev'?' (held for a check: Statistics › Recruiting)':e.h==='no'?' (refused)':''}`;
  }
  return esc(e.k);
}
function afList(events,empty){
  if(!events.length)return `<p class="hint">${empty}</p>`;
  return `<ol class="adin-feed">${events.map(e=>`<li class="adin-ev k-${esc(e.k)}"><time datetime="${new Date(e.t).toISOString()}" title="${esc(new Date(e.t).toLocaleString())}">${esc(rel(e.t))}</time><span class="adin-ic" aria-hidden="true">${AF_ICON[e.k]||'•'}</span><span class="adin-tx">${afLine(e)}${e.reg&&e.k!=='found'&&!['topic','reply','post'].includes(e.k)?` <span class="chip">${esc(regName(e.reg))}</span>`:''}</span></li>`).join('')}</ol>`;
}
function adminFeedView(){
  if(!AF.d&&!AF.busy&&!AF.err)setTimeout(()=>afLoad(false),0);
  const d=AF.d,c=d?d.counts:{},on=g=>AF.groups.includes(g);
  return admShell('admin-feed',`<p class="eyebrow">Admin portal</p><h1 class="display">Live feed</h1>
    <p class="lede">What players did lately, from what the server already keeps: foundings, wars and diplomacy, trade, board posts, purchases, recruits, reports, help queries, bug reports and staff actions. Letters between players are never shown.${d?` Read ${esc(rel(d.at))}.`:''} <button type="button" class="linkish" data-act="af-refresh"${AF.busy?' disabled':''}>${AF.busy?'Reading…':'Refresh'}</button></p>
    <div class="adst-pick"><div class="field"><label for="af-span">Time</label><select class="input" id="af-span">${AF_SPANS.map(([k,l])=>`<option value="${k}"${AF.span===k?' selected':''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label for="af-reg">Region</label><select class="input" id="af-reg"><option value="">All regions</option>${REGIONS.slice().sort((a,b)=>a.name<b.name?-1:1).map(r=>`<option value="${r.id}"${AF.reg===r.id?' selected':''}>${esc(r.name)}</option>`).join('')}</select></div>
      <label class="adm-onlyon"><input type="checkbox" id="af-auto"${AF.auto?' checked':''}> Refresh every minute</label></div>
    ${d?`<div class="adm-kpis">${`<div class="adm-kpi"><b>${stN(d.online)}</b><span><span class="adm-on" aria-hidden="true"></span> playing now</span></div>`}<div class="adm-kpi"><b>${stN(d.total)}</b><span>events in ${esc((AF_SPANS.find(s=>s[0]===d.span)||[])[1]||'').toLowerCase()}</span></div>${['found','war','dip','board'].map(g=>`<div class="adm-kpi"><b>${stN(c[g]||0)}</b><span>${esc(AF_GROUPS.find(x=>x[0]===g)[1].toLowerCase())}</span></div>`).join('')}</div>`:''}
    <div class="adin-chips" role="group" aria-label="Show only">${AF_GROUPS.map(([g,l])=>`<button type="button" class="btn ghost small" data-act="af-group" data-v="${g}" aria-pressed="${on(g)}">${esc(l)}${d?` <span class="chip">${stN(c[g]||0)}</span>`:''}</button>`).join('')}${AF.groups.length?'<button type="button" class="linkish" data-act="af-group" data-v="">Show everything</button>':''}</div>
    ${AF.err?`<p class="err" role="alert">${esc(AF.err)} <button type="button" class="linkish" data-act="af-refresh">Try again</button></p>`:''}
    ${d?afList(d.events,'Nothing happened in this time'+(AF.reg?' in '+esc(regName(AF.reg)):'')+(AF.groups.length?' of these kinds':'')+'.')+(d.events.length>=400?'<p class="hint">The 400 latest events. Choose a shorter time or fewer kinds to see the rest.</p>':''):'<p class="hint" role="status">Reading the feed…</p>'}`);
}
document.addEventListener('change',e=>{const t=e.target;if(!S.isOwner||S.view!=='admin-feed')return;
  if(t.id==='af-span'){AF.span=t.value;AF.d=null;afLoad(false);}
  if(t.id==='af-reg'){AF.reg=t.value;afLoad(false);}
  if(t.id==='af-auto'){AF.auto=t.checked;afTick();render();}});
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.isOwner)return;const a=el.dataset.act;
  if(a==='af-refresh'){afLoad(true);return;}
  if(a==='af-group'){const g=el.dataset.v;AF.groups=!g?[]:AF.groups.includes(g)?AF.groups.filter(x=>x!==g):AF.groups.concat(g);afLoad(false);}});

/* ── Watchlist & alerts ── */
const AW={d:null,a:null,busy:false,err:'',kind:'',cfg:null,cfgMsg:'',cfgBusy:false,unseen:0,unseenAt:0,counting:false};
const AW_KINDS=[['','All'],['reports','Reports'],['pop','Population'],['errors','Save errors'],['spike','Foundings'],['buy','Purchases'],['watch','Watched players'],['deploy','Deployments']];
const AW_CFG=[['reports','Reports against one player in 24 hours','times'],['popPct','Population growth in a day','per cent'],['popMin','…and at least','million'],['errors','Players with a save error in an hour','players'],['errPct','…and at least','per cent of those playing'],['spike','Foundings in an hour, against the week’s average','times'],['spikeMin','…and at least','nations']];
async function awLoad(){
  if(AW.busy)return;AW.busy=true;AW.err='';render();
  try{const [d,a]=await Promise.all([adminRequest({op:'watch',action:'list'}),adminRequest({op:'alerts'})]);AW.d=d;AW.a=a;AW.unseen=a.unseen;AW.unseenAt=Date.now();if(!AW.cfg)AW.cfg={...a.cfg};}
  catch(e){AW.err=e.message||'The watchlist could not be loaded.';}
  finally{AW.busy=false;if(S.view==='admin-watch')render();}
}
/* the menu's count of unseen alerts, at most once a minute while the portal is open */
function awCount(){
  if(AW.counting||Date.now()-AW.unseenAt<60000||!S.isOwner)return;AW.counting=true;
  adminRequest({op:'alerts',action:'count'}).then(r=>{const ch=r.unseen!==AW.unseen;AW.unseen=r.unseen;AW.unseenAt=Date.now();if(ch&&ADM_VIEWS.includes(S.view))render();},()=>{AW.unseenAt=Date.now();}).finally(()=>{AW.counting=false;});
}
async function awSeen(ids){
  try{const r=await adminRequest({op:'alerts',action:'seen',...(ids?{ids}:{})});AW.unseen=r.unseen;AW.unseenAt=Date.now();if(AW.a)for(const x of AW.a.alerts)if(!ids||ids.includes(x.id))x.seen=true;}
  catch(e){AW.err=e.message||'The alerts could not be marked.';}
  render();
}
async function awSaveCfg(){
  if(AW.cfgBusy||!AW.cfg)return;AW.cfgBusy=true;AW.cfgMsg='';render();
  try{const r=await adminRequest({op:'alerts',action:'cfg',cfg:AW.cfg});AW.cfg={...r.cfg};if(AW.a)AW.a.cfg=r.cfg;AW.cfgMsg='Saved. The next run of the alerts job uses these.';}
  catch(e){AW.cfgMsg='That did not work: '+(e.message||e.code||'unknown error');}
  finally{AW.cfgBusy=false;render();}
}
const AW_LVL={alert:'🚨',warn:'⚠️',info:'ℹ️'};
function awDiscord(run){
  if(!run)return 'The alerts job has not run yet: it runs every 15 minutes from the main branch (GitHub Actions › Alerts).';
  const s=String(run.discord||''),d=s==='off'?'Discord is not set up (add a STAFF_ALERT_WEBHOOK secret to the repository).':s==='paused'?'Posting to Discord is paused in the settings below.':s.startsWith('failed')?`The last post to Discord failed (${esc(s.slice(6).trim()||'no answer')}).`:'New alerts are posted to the staff Discord channel too.';
  return `The alerts job last ran ${esc(rel(run.at))}. ${d}`;
}
function awAlerts(){
  const A=AW.a;if(!A)return '';
  const L=A.alerts.filter(x=>!AW.kind||x.k===AW.kind),un=A.alerts.filter(x=>!x.seen).length;
  return `<p class="hint">${awDiscord(A.run)}</p>
    <div class="adin-chips" role="group" aria-label="Show only">${AW_KINDS.map(([k,l])=>{const n=k?A.alerts.filter(x=>x.k===k&&!x.seen).length:un;return `<button type="button" class="btn ghost small" data-act="aw-kind" data-v="${k}" aria-pressed="${AW.kind===k}">${esc(l)}${n?` <span class="chip">${n}</span>`:''}</button>`;}).join('')}${un?'<button type="button" class="btn small" data-act="aw-seen-all">Mark all as seen</button>':''}</div>
    ${L.length?`<ul class="adin-alerts">${L.map(x=>`<li class="adin-al lvl-${esc(x.lvl)}${x.seen?'':' new'}"><span class="adin-ic" aria-hidden="true">${AW_LVL[x.lvl]||'•'}</span><div><p class="adin-al-h"><b>${esc(x.ti)}</b>${x.seen?'':' <span class="chip">New</span>'}</p>${x.x?`<p class="hint">${esc(x.x)}</p>`:''}<p class="hint"><time title="${esc(new Date(x.t).toLocaleString())}">${esc(rel(x.t))}</time>${x.reg?' · '+esc(regName(x.reg)):''}</p></div>
      <div class="row">${x.uid?`<button class="btn ghost small" data-act="admin-inspect" data-id="${esc(x.uid)}">Inspect player</button>`:''}${x.k==='deploy'?'<button class="btn ghost small" data-act="adm-tab" data-v="admin-deploy">Deployment Operations</button>':''}${x.seen?'':`<button class="btn ghost small" data-act="aw-seen" data-id="${esc(x.id)}">Seen</button>`}</div></li>`).join('')}</ul>`:`<p class="hint">${A.alerts.length?'No alerts of this kind.':'No alerts in the last 30 days.'}</p>`}
    <details class="adin-cfg"><summary>Alert settings</summary><p class="hint">When the alerts job files an alert. Changes apply from its next run.</p>
      <div class="adin-cfg-g">${AW_CFG.map(([k,l,u])=>`<div class="field"><label for="aw-cfg-${k}">${esc(l)}</label><div class="row"><input class="input" type="number" id="aw-cfg-${k}" data-cfg="${k}" step="any" value="${esc(String(AW.cfg?AW.cfg[k]:''))}"><span class="hint">${esc(u)}</span></div></div>`).join('')}</div>
      ${[['buys','An alert for every purchase'],['watch','Alerts about watched players'],['discord','Post new alerts to Discord']].map(([k,l])=>`<label class="adm-onlyon"><input type="checkbox" data-cfg="${k}"${AW.cfg&&AW.cfg[k]?' checked':''}> ${esc(l)}</label>`).join(' ')}
      <div class="row" style="margin-top:12px"><button class="btn" data-act="aw-cfg-save"${AW.cfgBusy?' disabled':''}>${AW.cfgBusy?'Saving…':'Save settings'}</button><button class="btn ghost" data-act="aw-cfg-default">Back to the defaults</button></div>${AW.cfgMsg?`<p class="hint" aria-live="polite">${esc(AW.cfgMsg)}</p>`:''}</details>`;
}
function awDelta(a,b,fmt){if(a==null||b==null)return '';const d=a-b;if(!d)return '';return ` <span class="${d>0?'adin-up':'adin-down'}">${d>0?'+':'−'}${fmt(Math.abs(d))}</span>`;}
function awWatch(){
  const d=AW.d;if(!d)return '';
  if(!d.rows.length)return '<p class="hint">No one is on the watchlist. Inspect a player (Player search, the Live feed or Statistics) and add them under Watchlist on their page.</p>';
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nation</th><th>Region</th><th class="num">Population</th><th class="num">Cities</th><th class="num">Hexes</th><th class="num">Edicts decided</th><th class="num">Engagement</th><th class="num">Open reports</th><th>Last active</th><th>Why</th><th></th></tr></thead><tbody>
    ${d.rows.map(r=>{const n=r.now,b=r.base||{};return `<tr><td>${r.on?'<span class="adm-on" title="Online now" role="img" aria-label="Online now"></span> ':''}${esc(n?n.name:b.name||r.uid.slice(0,8))}${!n?' <span class="hint">no nation now</span>':n&&b.name&&n.name!==b.name?` <span class="hint">was ${esc(b.name)}</span>`:''}</td>
      <td>${n?esc(regName(n.reg)):'–'}${n&&b.reg&&n.reg!==b.reg?` <span class="hint">was ${esc(regName(b.reg))}</span>`:''}</td>
      <td class="num">${n?esc(fmtPop(Number(n.pop)||0)):'–'}${n?awDelta(n.pop,b.pop,v=>fmtPop(v)):''}</td><td class="num">${n?stN(n.cities):'–'}${n?awDelta(n.cities,b.cities,stN):''}</td><td class="num">${n?stN(n.claims):'–'}${n?awDelta(n.claims,b.claims,stN):''}</td><td class="num">${n?stN(n.dec):'–'}${n?awDelta(n.dec,b.dec,stN):''}</td>
      <td class="num">${admEng(r.eng)}</td><td class="num">${r.reports?`<b class="adin-down">${stN(r.reports)}</b>`:stN(r.reports)}</td><td>${r.on?'<b class="adm-on-t">Online now</b>':n&&n.t?esc(rel(n.t)):'–'}</td>
      <td>${esc(r.why)}<br><span class="hint">since ${esc(fmtDate(r.at))}</span></td>
      <td><div class="row"><button class="btn ghost small" data-act="admin-inspect" data-id="${esc(r.uid)}">Inspect</button>${n?(n.reg===REG.id?`<button class="btn ghost small" data-act="visit" data-id="${esc(r.uid)}">View nation</button>`:obsVisitBtn(n.reg,r.uid)):''}<button class="btn ghost small" data-act="aw-unwatch" data-id="${esc(r.uid)}">Take off</button></div></td></tr>`;}).join('')}</tbody></table></div>
    <p class="hint">The small figures are the change since each player was added.</p>
    <h3 class="help-h3">What they did in the last 7 days</h3>${afList(d.recent,'Nothing from the watched players in the last 7 days.')}`;
}
function adminWatchView(){
  if(!AW.d&&!AW.busy&&!AW.err)setTimeout(awLoad,0);
  return admShell('admin-watch',`<p class="eyebrow">Admin portal</p><h1 class="display">Watchlist &amp; alerts</h1>
    <p class="lede">The players the staff follow, and the alerts the alerts job files every 15 minutes: players reported again and again, nations growing too fast, save errors, a rush of foundings, purchases and what watched players do. <button type="button" class="linkish" data-act="aw-refresh"${AW.busy?' disabled':''}>${AW.busy?'Loading…':'Refresh'}</button></p>
    ${AW.err?`<p class="err" role="alert">${esc(AW.err)} <button type="button" class="linkish" data-act="aw-refresh">Try again</button></p>`:''}
    <section class="adst-sec"><h2 class="h2">Alerts${AW.unseen?` <span class="chip">${stN(AW.unseen)} new</span>`:''}</h2>${AW.a?awAlerts():AW.busy?'<p class="hint" role="status">Loading…</p>':''}</section>
    <section class="adst-sec"><h2 class="h2">Watchlist${AW.d?` <span class="hint">· ${stN(AW.d.rows.length)}</span>`:''}</h2>${AW.d?awWatch():''}</section>`);
}
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.cfg;if(!k||!AW.cfg||e.target.type!=='number')return;const v=Number(e.target.value);if(e.target.value!==''&&Number.isFinite(v))AW.cfg[k]=v;});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.cfg;if(!k||!AW.cfg||e.target.type!=='checkbox')return;AW.cfg[k]=e.target.checked;});
document.addEventListener('click',async e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.isOwner)return;const a=el.dataset.act;
  if(a==='aw-refresh'){AW.d=null;AW.a=null;awLoad();return;}
  if(a==='aw-kind'){AW.kind=el.dataset.v;render();return;}
  if(a==='aw-seen'){awSeen([el.dataset.id]);return;}
  if(a==='aw-seen-all'){awSeen(null);return;}
  if(a==='aw-cfg-save'){awSaveCfg();return;}
  if(a==='aw-cfg-default'){if(AW.a)AW.cfg={...AW.a.defaults};AW.cfgMsg='The defaults are filled in: save to use them.';render();return;}
  if(a==='aw-unwatch'){const uid=el.dataset.id;el.disabled=true;try{await adminRequest({op:'watch',action:'remove',uid});if(AW.d)AW.d.rows=AW.d.rows.filter(r=>r.uid!==uid);if(ADMX.player&&ADMX.player.uid===uid)ADMX.player.watch=null;}catch(err){AW.err=err.message||'That did not work.';}render();}});

ADM_VIEWS.push('admin-feed','admin-watch');
shell=(f=>function(){if(S.view==='admin-feed'&&S.isOwner)return adminFeedView();if(S.view==='admin-watch'&&S.isOwner)return adminWatchView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){
  if(v==='admin-watch'&&S.view!=='admin-watch'){AW.d=null;AW.a=null;AW.cfgMsg='';}
  if(v!=='admin-feed')clearTimeout(AF.timer);
  const r=f.apply(this,arguments);if(v==='admin-feed'&&AF.d)afLoad(true);return r;})(go);

/* ── Frontier Orchestrator ──
   Game Control > Frontier Orchestrator (functions/efo.js, docs/frontier-orchestrator.md): what the orchestrator
   measured on the last five minute tick, what it decided and why, and the controls that change it. Everything on this
   page comes from one console request (op 'efo'): the state document, the settings and the last 200 log entries.
   Every action here is audited with the actor and a reason, and an override an admin sets is read by the engine as an
   input and never overwritten by it. */
const EFO={d:null,busy:false,err:'',cfg:null,cfgMsg:'',cfgBusy:false,why:'',sel:'',pick:{},prio:{},sim:null,simId:'reddit',simBusy:false,msg:''};
const EFO_LIFE={dormant:['Dormant',''],preparing:['Preparing','hi'],open:['Open',''],frontier:['Frontier','ok'],thriving:['Thriving',''],limited:['Limited','hi'],full:['Full','war'],suspended:['Suspended','war']};
const EFO_MODE={normal:'Normal',elevated:'Elevated',surge:'Surge',breakout:'Breakout',hypergrowth:'Hypergrowth'};
const EFO_MODE_COL={normal:'var(--ink-3)',elevated:'var(--accent)',surge:'var(--stamp)',breakout:'var(--down)',hypergrowth:'var(--down)'};
/* the flags, in the order they are switched on (docs, section 18) */
const EFO_SWITCH=[
  ['monitor','Monitoring','Gather the metrics, write the ledger, the state and the log. Phase I, and all this ships with.'],
  ['shadow','Shadow orchestration','Record what allocation and activation would have done. Phase II.'],
  ['allocate','Intelligent allocation','EFO chooses the region newcomers are recommended, and players see the regional labels. Phase III.'],
  ['enforce','Enforce regional room','The server refuses a founding that would take a region past its room. Without this the limit is a check in the browser only.'],
  ['activate','Autonomous expansion','Prepare and open regions without an admin. Phase IV, which needs approval.'],
  ['announce','Announce a new frontier','Publish the development news post when a region opens.'],
  ['dryRun','Dry run','Decide everything and write the log, change nothing else.'],
];
const EFO_CFG=[
  ['Growth thresholds','Valid foundings in the five minute window at which each mode begins.',[['elevated','Elevated'],['surge','Surge'],['breakout','Breakout'],['hypergrowth','Hypergrowth'],['cooldown','Cooldown, minutes'],['stabilize','Quiet runs before a downgrade']]],
  ['Allocation weights','Shared out over the factors a region has, so a factor with nothing to measure neither rewards nor punishes it.',[['wLand','Available settlement land'],['wDensity','Active player density'],['wCapacity','Remaining capacity'],['wPressure','Recent founding pressure'],['wPerf','Regional performance (no measurement yet)'],['bandLow','Density band from, per cent'],['bandHigh','Density band to, per cent'],['pressureRef','Foundings in 15 minutes that score pressure at zero']]],
  ['Capacity and preparation','When a region is prepared, when allocation is reduced, and how far ahead demand is covered.',[['cap','Room a region'],['prepareAt','Prepare at, per cent'],['redirectAt','Reduce allocation at, per cent'],['leadTime','Preparation lead, minutes'],['horizon','Demand horizon, minutes'],['safety','Safety buffer, per cent'],['minSamples','Foundings in the hour before a rate is estimated']]],
  ['Suspicious growth','Signals only. Nothing here bans, hides or refuses a player.',[['susN','Foundings in the hour before anything is said'],['susAcct','Foundings a distinct account that count as a cluster'],['susIp','Foundings a distinct address group that count as a cluster'],['susVia','One recruiting channel’s share, per cent'],['susErr','Save error share, per cent'],['susAlert','Score at which an alert is filed']]],
];
const efoReg=id=>(EFO.d&&EFO.d.state&&EFO.d.state.regions&&EFO.d.state.regions[id])||null;
const efoRows=()=>{const st=EFO.d&&EFO.d.state;if(!st||!st.regions)return [];
  const rank=r=>({frontier:0,open:1,thriving:1,preparing:2,limited:3,full:4,dormant:5,suspended:6})[r.state]??7;
  return Object.entries(st.regions).map(([id,r])=>({id,...r})).sort((a,b)=>rank(a)-rank(b)||(b.score||0)-(a.score||0)||a.id.localeCompare(b.id));};
async function efoLoad(force){
  if(EFO.busy)return;EFO.busy=true;EFO.err='';render();
  try{const d=await adminRequest({op:'efo'});EFO.d=d;if(!EFO.cfg||force)EFO.cfg={...d.cfg};if(!EFO.sel)EFO.sel=(d.state&&d.state.frontier)||'';}
  catch(e){EFO.err=e.message||'The orchestrator could not be read.';}
  finally{EFO.busy=false;if(S.view==='admin-efo')render();}
}
async function efoSaveCfg(){
  if(EFO.cfgBusy||!EFO.cfg)return;EFO.cfgBusy=true;EFO.cfgMsg='';render();
  try{const r=await adminRequest({op:'efoCfg',cfg:EFO.cfg});EFO.cfg={...r.cfg};if(EFO.d)EFO.d.cfg=r.cfg;
    EFO.cfgMsg=r.changed.length?'Saved. The next evaluation uses these, and a founding within a minute.':'Saved: no value changed.';}
  catch(e){EFO.cfgMsg='That did not work: '+(e.message||e.code||'unknown error');}
  finally{EFO.cfgBusy=false;render();}
}
/* a flag is a setting like any other, so switching one is the same audited write */
async function efoFlag(k,on){
  if(!EFO.cfg)return;EFO.cfg={...EFO.cfg,[k]:on};await efoSaveCfg();await efoLoad(false);
}
async function efoAct(action,reg,n){
  const why=EFO.why.trim();
  if(!why){EFO.msg='Write why first: every action here goes to the audit log with a reason.';render();document.getElementById('efo-why')?.focus();return;}
  EFO.busy=true;EFO.msg='';render();
  try{await adminRequest({op:'efoAct',action,...(reg?{reg}:{}),...(n===undefined?{}:{n}),reason:why});
    EFO.msg='Done: '+action+(reg?' '+regName(reg):'')+'.';EFO.why='';EFO.busy=false;await efoLoad(false);}
  catch(e){EFO.msg='That did not work: '+(e.message||e.code||'unknown error');EFO.busy=false;render();}
}
async function efoRunSim(){
  if(EFO.simBusy)return;EFO.simBusy=true;render();
  try{EFO.sim=await adminRequest({op:'efoSim',scenario:EFO.simId});}
  catch(e){EFO.sim={err:e.message||'The scenario could not be run.'};}
  finally{EFO.simBusy=false;render();}
}
const efoPc=v=>Math.round(Number(v)||0)+'%';
const efoNum=v=>Number.isFinite(Number(v))?stN(Math.round(Number(v)*100)/100):'–';
const efoClock=t=>t?new Date(t).toLocaleTimeString():'–';
const efoTtc=r=>r.state==='full'?'Full':r.state==='dormant'||r.state==='preparing'?'–':r.ttc==null?'No growth':r.ttc>=2880?'Over two days':stN(r.ttc)+' min';
/* the 24 hour chart: one bar a run, coloured by the mode that run was in, with a marker where the mode changed */
function efoChart(){
  const h=(EFO.d&&EFO.d.state&&Array.isArray(EFO.d.state.hist)?EFO.d.state.hist:[]).slice(-288);
  if(h.length<2)return '<p class="hint">The chart fills in as the evaluation runs: one bar every five minutes, a day in all.</p>';
  const max=Math.max(1,...h.map(p=>Number(p.f5)||0)),W=288*4,H=120;let out='',prev='';
  h.forEach((p,i)=>{
    const v=Math.max(0,Number(p.f5)||0),m=EFO_MODE[p.mode]?p.mode:'normal',bh=Math.max(1,Math.round(v/max*(H-18)));
    out+=`<rect x="${i*4}" y="${H-bh}" width="3" height="${bh}" fill="${EFO_MODE_COL[m]}" opacity="${m==='normal'?0.42:0.88}"/>`;
    if(prev&&m!==prev){
      out+=`<line x1="${i*4}" y1="0" x2="${i*4}" y2="${H}" stroke="var(--rule-2)" stroke-dasharray="2 3"/>`;
      out+=`<text x="${i*4+4}" y="11" font-family="IBM Plex Mono, monospace" font-size="9" fill="${EFO_MODE_COL[m]}" letter-spacing="0.08em">${esc(EFO_MODE[m].toUpperCase())}</text>`;
    }
    prev=m;
  });
  const first=h[0],last=h[h.length-1];
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="140" preserveAspectRatio="none" role="img" aria-label="Foundings every five minutes over the last day, highest ${max}, now in ${esc(EFO_MODE[last.mode]||'Normal')}">${out}</svg>
    <div class="row" style="justify-content:space-between;margin-top:4px"><span class="hint" style="margin:0">${esc(efoClock(first.t))}</span><span class="hint" style="margin:0">${esc(efoClock(last.t))}</span></div>`;
}
function efoKpis(){
  const st=EFO.d.state,f=EFO.d.cfg,mins=st.modeSince?Math.max(0,Math.round((Date.now()-st.modeSince)/60000)):0;
  const auto=!f.monitor?'Off':f.dryRun?'Dry run':f.activate&&!st.frozen?'Autonomous':f.allocate?'Allocating':f.shadow?'Shadow':'Monitoring';
  const kpi=(v,l,cls)=>`<div class="adm-kpi"><b${cls?` class="${cls}"`:''}>${v}</b><span>${l}</span></div>`;
  return `<div class="adm-kpis">
    ${kpi(esc(EFO_MODE[st.mode]||'Normal'),`EFO mode, for ${stN(mins)} minute${mins===1?'':'s'}`,'efo-mode')}
    ${kpi(esc(auto)+(st.frozen?' (frozen)':''),'Automation',  'efo-sm')}
    ${kpi(st.frontier?esc(regName(st.frontier)):'None','Frontier region'+(st.frontierBy==='admin'?', an admin’s choice':''),'efo-sm')}
    ${kpi(esc(efoClock(st.at)),'Last evaluation, '+esc(rel(st.at)),'efo-sm')}
    ${kpi(st.last&&st.last.activation?esc(efoClock(st.last.activation)):'None yet','Last region opened','efo-sm')}
    ${kpi(efoNum(st.v5),'Growth velocity, foundings a minute')}
    ${kpi((Number(st.acc)>0?'+':'')+efoNum(st.acc),'Acceleration, a minute a minute')}
    ${kpi(stN(st.world.available),'Room left in the open regions')}
    ${kpi(stN(st.world.open)+' / '+stN(st.world.dormant),'Regions open and dormant')}
    ${kpi(stN(st.susp.score)+' / 100','Suspicion score'+(st.susp.flagged?', '+stN(st.susp.flagged)+' flagged':''))}</div>`;
}
function efoWins(){
  const st=EFO.d.state,W=[['Last minute','m1'],['Last 5 minutes','m5'],['Last 15 minutes','m15'],['Last hour','m60'],['Last 24 hours','h24']];
  return `<div class="efo-wins">${W.map(([l,k])=>`<div class="efo-win"><b>${stN(st.w[k]||0)}</b><span>${l}</span>${st.tw[k]!=null?`<i>${stN(st.tw[k])} trusted</i>`:'<i>&nbsp;</i>'}</div>`).join('')}</div>`;
}
function efoTable(){
  const st=EFO.d.state,rows=efoRows();
  const bar=(occ,cls)=>`<div class="adm-bar${cls}" role="img" aria-label="${Math.round(occ*100)} per cent full"><i style="width:${(Math.min(1,occ)*100).toFixed(1)}%"></i></div>`;
  const say=r=>r.state==='frontier'?'Frontier: newcomers are recommended here':r.state==='full'?'Fully settled':r.state==='limited'?'Limited: automatic allocation reduced'
    :r.state==='preparing'?'Preparing since '+efoClock(r.prep):r.state==='dormant'?'Dormant: an admin or a projection opens it':r.state==='suspended'?'Suspended for maintenance'
    :r.alloc==='off'?'Taken out of automatic allocation by an admin':'Open for settlement';
  return `<div class="tbl-wrap"><table class="tbl" style="min-width:1040px"><thead><tr>
    <th>Region</th><th class="num">Nations</th><th class="num">Room</th><th>Occupancy</th><th class="num">Playing</th><th class="num">Land free</th>
    <th class="num">Per 5 min</th><th class="num">Full in</th><th>Lifecycle</th><th class="num">Score</th><th class="num">Priority</th><th>Recommendation</th></tr></thead><tbody>
    ${rows.map(r=>{const occ=(Number(r.occ)||0)/100,L=EFO_LIFE[r.state]||['Open',''],cls=r.state==='frontier'?' class="efo-front"':r.state==='full'?' class="efo-full"':'';
      return `<tr${cls}><td><button type="button" class="linkish" data-act="efo-why" data-id="${esc(r.id)}"><b>${esc(regName(r.id))}</b></button></td>
        <td class="num">${stN(r.n)}</td><td class="num">${stN(r.cap)}</td>
        <td>${bar(occ,occ>=1?' full':occ*100>=EFO.d.cfg.redirectAt?' hi':'')}<span class="hint" style="margin:0;font-size:11.5px">${efoPc(r.occ)}</span></td>
        <td class="num">${stN(r.online)}</td><td class="num">${r.land==null?'–':efoPc(r.land*100)}</td>
        <td class="num">${efoNum(r.r5*5)}</td><td class="num">${esc(efoTtc(r))}</td>
        <td><span class="chip ${L[1]}">${L[0]}</span>${r.alloc==='off'?' <span class="chip">Set aside</span>':''}</td>
        <td class="num">${r.state==='dormant'||r.state==='suspended'||r.state==='full'?'–':efoNum(r.score)}</td>
        <td class="num">${r.prio?stN(r.prio):'–'}</td><td class="hint" style="margin:0">${esc(say(r))}</td></tr>`;}).join('')}
    </tbody></table></div>
    <h3 class="h3">Why this region</h3>
    <div class="efo-panel"><p class="efo-why">${esc((efoReg(EFO.sel||st.frontier)||{}).why||'Choose a region in the table above.')}</p>
    ${efoParts(EFO.sel||st.frontier)}</div>`;
}
/* the factors behind one region's score, and the share each weight came to after the spread */
function efoParts(id){
  const r=efoReg(id),P=r&&r.parts;if(!P||!Object.keys(P).length)return '';
  const NAME={land:'Available settlement land',density:'Active player density',capacity:'Remaining capacity',pressure:'Recent founding pressure',perf:'Regional performance'};
  return `<div class="tbl-wrap" style="margin-top:12px;border:0"><table class="tbl" style="min-width:420px"><thead><tr><th>Factor</th><th class="num">Reading</th><th class="num">Weight</th><th class="num">Points</th></tr></thead><tbody>
    ${Object.entries(P).map(([k,v])=>`<tr><td>${esc(NAME[k]||k)}</td><td class="num">${efoNum(v.v)}</td><td class="num">${efoNum(v.share)}%</td><td class="num">${efoNum(v.points)}</td></tr>`).join('')}
    <tr><td><b>Score</b></td><td class="num"></td><td class="num">100%</td><td class="num"><b>${efoNum(r.score)}</b></td></tr></tbody></table></div>`;
}
function efoControls(){
  const st=EFO.d.state,cfg=EFO.cfg||EFO.d.cfg,rows=efoRows();
  const opts=(list,sel)=>list.map(r=>`<option value="${esc(r.id)}"${r.id===sel?' selected':''}>${esc(regName(r.id))}${r.state==='dormant'?' (dormant)':r.state==='preparing'?' (preparing)':r.state==='full'?' (full)':''}</option>`).join('');
  const pick=(k,list,sel)=>`<select class="input" data-efo-pick="${k}" style="flex:1 1 160px">${opts(list,EFO.pick[k]||sel)}</select>`;
  const open=rows.filter(r=>['open','thriving','frontier','limited'].includes(r.state)),dorm=rows.filter(r=>['dormant','preparing'].includes(r.state));
  return `<div class="efo-grid">
    <div class="efo-panel"><b>Automation</b>
      <div style="margin-top:10px">${EFO_SWITCH.map(([k,l,x])=>`<label class="efo-sw"><input type="checkbox" data-efo-flag="${k}"${cfg[k]?' checked':''}${EFO.cfgBusy?' disabled':''}><span><b>${esc(l)}</b><span>${esc(x)}</span></span></label>`).join('')}
        <label class="efo-sw"><input type="checkbox" data-efo-freeze="1"${st.frozen?' checked':''}><span><b>Freeze activation</b><span>Stop automatic activation and leave monitoring and allocation running. Needs a reason below.</span></span></label></div>
      <p class="efo-note">Switching one of these is an audited setting change. A founding takes a changed flag within a minute, the evaluation on its next run.</p></div>

    <div class="efo-panel"><b>Regions</b>
      <p class="hint" style="margin:6px 0 12px">An override set here is an input the engine reads and never overwrites. Write why first: it goes to the audit log.</p>
      <div class="field"><label for="efo-why">Why this change</label><input class="input" id="efo-why" maxlength="300" value="${esc(EFO.why)}" placeholder="For example: opening Terra early for the weekend"></div>
      <p class="eyebrow" style="margin-top:14px">Designate the frontier</p>
      <div class="row" style="margin:6px 0 14px">${pick('frontier',open,st.frontier)}<button class="btn small" data-act="efo-do" data-v="frontier">Designate</button></div>
      <p class="eyebrow">Open a dormant region</p>
      <div class="row" style="margin:6px 0 14px">${dorm.length?pick('activate',dorm,dorm[0]&&dorm[0].id)+'<button class="btn small" data-act="efo-do" data-v="activate">Open</button><button class="btn small ghost" data-act="efo-do" data-v="prepare">Prepare</button>':'<span class="hint" style="margin:0">Every region is open. Nothing is left to prepare.</span>'}</div>
      <p class="eyebrow">Automatic allocation</p>
      <div class="row" style="margin:6px 0 14px">${pick('alloc',rows,st.frontier)}<button class="btn small ghost" data-act="efo-do" data-v="allocOff">Set aside</button><button class="btn small ghost" data-act="efo-do" data-v="allocOn">Put back</button></div>
      <p class="eyebrow">Priority</p>
      <div class="row" style="margin:6px 0 14px">${pick('prio',rows,st.frontier)}<input class="input" data-efo-prio="1" type="number" min="-9" max="9" step="1" value="${stN(Number(EFO.prio.n)||0)}" style="flex:0 0 76px"><button class="btn small ghost" data-act="efo-do" data-v="priority">Set</button></div>
      <div class="row"><button class="btn small ghost" data-act="efo-do" data-v="recount">Recount the counters</button><button class="btn small ghost" data-act="efo-do" data-v="defaults">Clear every override</button></div>
      ${EFO.msg?`<p class="hint" aria-live="polite">${esc(EFO.msg)}</p>`:''}</div>

    ${EFO_CFG.map(([title,x,keys])=>`<div class="efo-panel"><b>${esc(title)}</b><p class="hint" style="margin:6px 0 0">${esc(x)}</p>
      <div class="efo-cfg">${keys.map(([k,l])=>`<label for="efo-c-${k}">${esc(l)}</label><input class="input" type="number" step="any" id="efo-c-${k}" data-efo-cfg="${k}" value="${esc(String(cfg[k]))}"${k==='wPerf'?' disabled':''}>`).join('')}</div></div>`).join('')}

    <div class="efo-panel"><b>Simulator</b>
      <p class="hint" style="margin:6px 0 12px">Runs a scenario through the engine, which is a pure function with no database handle, so no simulation can touch a nation, a region or a counter. It uses the regions as the last evaluation measured them.</p>
      <select class="input" data-efo-sim="1" style="margin-bottom:12px">${(EFO.d.scenarios||[]).map(s=>`<option value="${esc(s.id)}"${s.id===EFO.simId?' selected':''}>${esc(s.name)}</option>`).join('')}</select>
      <div class="row"><button class="btn" data-act="efo-sim"${EFO.simBusy?' disabled':''}>${EFO.simBusy?'Running…':'Run scenario'}</button></div>
      ${efoSimOut()}</div>
    </div>
    <div class="row" style="margin-top:14px"><button class="btn" data-act="efo-cfg-save"${EFO.cfgBusy?' disabled':''}>${EFO.cfgBusy?'Saving…':'Save settings'}</button>
      <button class="btn ghost" data-act="efo-cfg-default">Back to the defaults</button></div>
    ${EFO.cfgMsg?`<p class="hint" aria-live="polite">${esc(EFO.cfgMsg)}</p>`:''}`;
}
function efoSimOut(){
  const s=EFO.sim;if(!s)return '<p class="efo-note">Nothing run yet.</p>';
  if(s.err)return `<p class="err" role="alert">${esc(s.err)}</p>`;
  return `<p class="efo-note">${esc(s.name)}: mode ${esc(EFO_MODE[s.mode]||s.mode)}, frontier ${esc(s.frontier?regName(s.frontier):'none')},
    ${s.prepare.length?esc(s.prepare.map(regName).join(', '))+' would be prepared':'nothing would be prepared'},
    suspicion ${stN(s.susp)} of 100${s.trunc?', the window truncated':''}${s.warn==='critical'?', capacity critical':s.warn==='short'?', growth outruns the room':''}.
    ${s.alloc.length?'Allocation order: '+esc(s.alloc.map(regName).join(', '))+'.':''}</p>`;
}
function efoSus(){
  const st=EFO.d.state,P=st.susp.parts||{},cfg=EFO.d.cfg;
  const verdict=v=>Number(v)>0.5?'<span class="chip war">High</span>':Number(v)>0.2?'<span class="chip hi">Watch</span>':'<span class="chip ok">Normal</span>';
  const R=[
    ['Foundings in the last hour, counted',stN(st.susp.n),st.susp.n<cfg.susN?'<span class="chip ok">Too few to judge</span>':'<span class="chip ok">Counted</span>'],
    ['Share with a linked sign in',efoPc(st.susp.rg),'<span class="chip ok">Guests are expected</span> a guest is never treated as a bot on its own'],
    ['Foundings in a flagged address group',P.addr?efoPc(P.addr.v*100):'0%',P.addr?verdict(P.addr.v):'<span class="chip ok">Normal</span>'],
    ['Foundings in a flagged account',P.acct?efoPc(P.acct.v*100):'0%',P.acct?verdict(P.acct.v):'<span class="chip ok">Normal</span>'],
    ['One recruiting channel’s share, above the threshold',P.chan?efoPc(P.chan.v*100):'0%',P.chan?verdict(P.chan.v):'<span class="chip ok">Normal</span>'],
    ['Foundings refused as a banned account’s sign in',P.ban?efoNum(P.ban.v*10):'0',P.ban?verdict(P.ban.v):'<span class="chip ok">Normal</span>'],
    ['Players reporting a save error',P.errs?efoPc(P.errs.v*100+cfg.susErr):'–',P.errs?verdict(P.errs.v):'<span class="chip ok">Normal</span>'],
  ];
  return `<div class="tbl-wrap"><table class="tbl" style="min-width:620px"><thead><tr><th>Signal</th><th class="num">Reading</th><th>Assessment</th></tr></thead><tbody>
    ${R.map(r=>`<tr><td>${esc(r[0])}</td><td class="num">${esc(r[1])}</td><td>${r[2]}</td></tr>`).join('')}
    <tr><td><b>Suspicion score</b></td><td class="num"><b>${stN(st.susp.score)} / 100</b></td><td class="hint" style="margin:0">Expansion uses the trusted rate, which leaves the flagged clusters out. Occupancy and the room limit always use the real count.</td></tr>
    </tbody></table></div>${st.susp.why&&st.susp.why.length?`<p class="hint">${esc(st.susp.why.join('; '))}</p>`:''}`;
}
function efoLog(){
  const L=(EFO.d.log||[]);
  if(!L.length)return '<p class="hint">Nothing logged yet. Entries are written only when something changes.</p>';
  return `<div class="efo-log">${L.map(l=>`<div class="k-${esc(l.k)}"><span class="t">${esc(efoClock(l.t))}</span>  <b>${esc(l.k)}</b>${l.reg?'  '+esc(regName(l.reg)):''}${l.by&&l.by!=='efo'?'  by an admin':''}<br><i>${esc(l.ti)}${l.x?'. '+esc(l.x):''}</i></div>`).join('')}</div>
    <p class="efo-note">The last ${stN(L.length)} entries. Each one is kept 30 days and then expires on its own.</p>`;
}
function adminEfoView(){
  if(!EFO.d&&!EFO.busy&&!EFO.err)setTimeout(()=>efoLoad(true),0);
  const d=EFO.d,st=d&&d.state;
  const head=`<p class="eyebrow">Admin portal &middot; Game Control</p><h1 class="display">Frontier Orchestrator</h1>
    <p class="lede">What the orchestrator measured on the last five minute tick, what it decided and why. Deterministic throughout: no AI and no outside service takes part in any of it.
      <button type="button" class="linkish" data-act="efo-refresh"${EFO.busy?' disabled':''}>${EFO.busy?'Loading…':'Refresh'}</button></p>
    ${EFO.err?`<p class="err" role="alert">${esc(EFO.err)} <button type="button" class="linkish" data-act="efo-refresh">Try again</button></p>`:''}`;
  if(!st)return admShell('admin-efo',head+(EFO.busy?admSkel(8):d?'<p class="hint">The evaluation has not run yet. It runs on the front page schedule, every five minutes, and writes its state the first time it does.</p>':''));
  const w=st.world,warn=w.critical?`<div class="efo-warn"><b>Capacity notice</b>Every open region is full. ${stN(w.active)} active nations in ${stN(w.open)} regions, room for ${stN(w.cap)}. ${w.dormant?stN(w.dormant)+' dormant region'+(w.dormant===1?'':'s')+' can still be opened.':'No dormant region is left: the world cannot grow further without new regions, which is not part of this system.'}</div>`
    : w.short>0?`<div class="efo-warn"><b>Capacity notice</b>Growth is outrunning the room that is left. The next ${stN(d.cfg.leadTime+d.cfg.horizon)} minutes want about ${stN(w.demand)} places and ${stN(w.available)} are left. ${stN(w.short)} more region${w.short===1?'':'s'} would be needed than can be opened.</div>`:'';
  return admShell('admin-efo',`${head}
    <p class="hint">Last evaluation ${esc(rel(st.at))}, at ${esc(efoClock(st.at))}. ${st.trunc?`The founding window was saturated: ${stN(st.read)} entries read, so the hour's rate is taken over the span they cover.`:''}</p>
    <h2 class="h2">Operational overview</h2>${efoKpis()}${warn}
    ${st.shadow?`<p class="hint">Shadow: this run would have recommended ${esc(st.shadow.frontier?regName(st.shadow.frontier):'no region')}${st.shadow.prepare&&st.shadow.prepare.length?' and prepared '+esc(st.shadow.prepare.map(regName).join(', ')):''}.</p>`:''}
    <h2 class="h2">Live growth monitoring</h2>
    <p class="hint">Valid foundings, counted from the server written ledger with the database's own times. Trusted foundings leave out the clusters the suspicion signals flagged.</p>
    ${efoWins()}
    <div class="efo-panel"><div class="row" style="justify-content:space-between;align-items:baseline"><b>Foundings every five minutes, last 24 hours</b>
      <span class="hint" style="margin:0">Bars are coloured by mode. Markers are mode changes.</span></div>
      <div style="margin-top:12px">${efoChart()}</div></div>
    <h2 class="h2">Regional capacity</h2>
    <p class="hint">${stN(d.regions.length)} regions, room for ${stN(d.cfg.cap)} active nations each and ${stN(300)} for Terra. The score is the weighted allocation score of the factors a region has; a factor with no measurement spreads its weight over the rest.</p>
    ${efoTable()}
    <h2 class="h2">Manual controls</h2>
    <p class="hint">Every action here is written to the audit log with the actor, the values before and after, and a reason.</p>
    ${efoControls()}
    <h2 class="h2">Suspicious growth</h2>
    <p class="hint">Signals only. EFO never bans, hides or refuses a player, and an unverified or guest account is never treated as a bot on its own. Nothing here fingerprints a browser: an address and an account reach the ledger only as salted hashes that cannot be turned back into either.</p>
    ${efoSus()}
    <h2 class="h2">Decision log</h2>${efoLog()}`);
}
document.addEventListener('input',e=>{
  const t=e.target;if(!S.isOwner||S.view!=='admin-efo'||!t.dataset)return;
  if(t.id==='efo-why'){EFO.why=t.value;return;}
  if(t.dataset.efoPrio){EFO.prio.n=t.value;return;}
  const k=t.dataset.efoCfg;
  if(k&&EFO.cfg){const v=Number(t.value);if(t.value!==''&&Number.isFinite(v))EFO.cfg[k]=v;}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!S.isOwner||S.view!=='admin-efo'||!t.dataset)return;
  if(t.dataset.efoPick){EFO.pick[t.dataset.efoPick]=t.value;return;}
  if(t.dataset.efoSim){EFO.simId=t.value;return;}
  if(t.dataset.efoFlag){efoFlag(t.dataset.efoFlag,t.checked);return;}
  if(t.dataset.efoFreeze){efoAct(t.checked?'freeze':'unfreeze');return;}
});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!S.isOwner||S.view!=='admin-efo')return;const a=el.dataset.act;
  if(a==='efo-refresh'){EFO.d=null;efoLoad(true);return;}
  if(a==='efo-why'){EFO.sel=el.dataset.id;render();return;}
  if(a==='efo-sim'){efoRunSim();return;}
  if(a==='efo-cfg-save'){efoSaveCfg();return;}
  if(a==='efo-cfg-default'){if(EFO.d)EFO.cfg={...EFO.d.defaults};EFO.cfgMsg='The defaults are filled in: save to use them.';render();return;}
  if(a==='efo-do'){
    const v=el.dataset.v,key=v==='frontier'?'frontier':v==='activate'||v==='prepare'?'activate':v==='priority'?'prio':'alloc';
    const rows=efoRows(),fallback=rows[0]&&rows[0].id;
    const reg=['recount','defaults'].includes(v)?'':(EFO.pick[key]||(v==='activate'||v==='prepare'?(rows.find(r=>r.state==='dormant'||r.state==='preparing')||{}).id:(EFO.d.state.frontier||fallback)));
    efoAct(v,reg,v==='priority'?Number(EFO.prio.n)||0:undefined);
  }
});
ADM_VIEWS.push('admin-efo');
shell=(f=>function(){if(S.view==='admin-efo'&&S.isOwner)return adminEfoView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v==='admin-efo'&&S.view!=='admin-efo'){EFO.msg='';EFO.cfgMsg='';}return f.apply(this,arguments);})(go);


/*@lazy staff*/
/* ───────── the seven additions to the portal's Statistics (the owner's pick, 27 December 2026) ─────────
   1 and 2, the nights: what the nightly record holds, which nights are estimates and whether last night is missing
   (functions/stats-gap.js). 3, from a visitor to a nation (functions/visits.js). 5, the first day against a week later
   (functions/stats-first.js). 11, the storehouses (functions/stats-stock.js). 18, the newer features and who came back
   (functions/stats-use.js). 20, the morning summary (functions/stats-morning.js), on Statistics and on the Overview.
   Every figure is counted on the server; this part only puts it into words and tables. CSS prefix sv7. */
const SV7={size:'all',res:'food'};
const sv7Day=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'});
const sv7Yest=now=>new Date(now-DAY).toISOString().slice(0,10);
/* days in a row said as one: "11 to 25 December", "3 December and 11 to 25 December" */
function sv7Runs(days){
  const R=[];for(const d of days){const l=R[R.length-1];if(l&&Date.parse(d)-Date.parse(l[1])===DAY)l[1]=d;else R.push([d,d]);}
  const say=([a,b])=>a===b?sv7Day(a):a.slice(0,7)===b.slice(0,7)?`${+a.slice(8)} to ${sv7Day(b)}`:`${sv7Day(a)} to ${sv7Day(b)}`,W=R.map(say);
  return W.length>1?W.slice(0,-1).join(', ')+' and '+W[W.length-1]:W[0]||'';
}
/* ── the nights (2) ── */
function sv7Nights(N){
  if(!N)return '';
  if(!N.last)return '<p class="hint sv7-n">No night has been recorded yet: the Statistics workflow takes the first one after midnight UTC.</p>';
  const miss=N.miss.filter(d=>d!==sv7Yest(Date.now())||N.late);
  return `<p class="hint sv7-n">Last night on record: <b>${esc(sv7Day(N.last.d))}</b>${N.last.at?`, taken ${esc(rel(N.last.at))}`:''}.${N.est.length?` The ${N.est.length===1?'night':'nights'} of ${esc(sv7Runs(N.est))} ${N.est.length===1?'was':'were'} missed and later filled in from what each nation keeps: ${N.est.length===1?'an estimate that counts':'estimates that count'} at least so many, drawn paler. What can no longer be told is left out.`:''}</p>
    ${miss.length?`<p class="err sv7-n" role="alert">Missing: ${esc(sv7Runs(miss))}. The Statistics workflow on GitHub (stats.yml) records the nights and fills the missing ones when it next runs.</p>`:''}`;
}
/* ── the morning summary (20) ── */
const ST_USE={parpari:'Par Pari',venture:'Joint ventures',embassy:'Embassies',market:'The Bureau’s market',landdeal:'Land deals',riddle:'Riddle of the week',certamen:'Certamen',cache:'Survey caches',supply:'Supply Caches sent',peep:'The Flock',brief:'Daily briefings',loan:'Museum loans',welcome:'Welcome baskets',design:'Customise',sanction:'Embargoes'};
const sv7Said=k=>(k[2]>0?'more than usual':k[2]<0?'fewer than usual':'about as usual')+(k[1]==null?'':` (${stN(k[1])})`);
function sv7Morning(M,N){
  if(!M)return '';
  const f=M.f||{},L=[],late=N&&N.late,yes=M.d===sv7Yest(Date.now()),one=(k,s,p)=>`<b>${stN(k[0])}</b> ${k[0]===1?s:p}`,as=k=>k[1]==null?'':', '+sv7Said(k);
  if(f.a1)L.push(`${one(f.a1,'nation','nations')} played${as(f.a1)}.`);
  if(f.dec1)L.push(`${f.deciders1?`${one(f.deciders1,'nation','nations')} decided `:''}${one(f.dec1,'edict','edicts')}${f.deciders1?'':' decided'}${as(f.dec1)}.`);
  if(f.visitors1)L.push(`${one(f.visitors1,'new visitor','new visitors')} opened the game${as(f.visitors1)}${f.new1?`, and ${one(f.new1,'nation was','nations were')} founded${as(f.new1)}`:''}.`);
  const out=(l,w)=>l&&l.length?`${w}: ${l.map(x=>`${esc((x.g==='use'?ST_USE[x.k]:(ST_ACT[x.k]||[])[0])||x.k)} <b>${stN(x.v)}</b>${x.g==='use'?(x.v===1?' nation':' nations'):''} (usually ${stN(x.u)})`).join(', ')}.`:'';
  const up=out(M.up,'Well up'),down=out(M.down,'Well down');if(up)L.push(up);if(down)L.push(down);
  const b=M.base||{};
  return `<section class="sv7-m${late?' late':''}" aria-labelledby="sv7-mh"><h2 class="h2" id="sv7-mh">${yes?'Yesterday':'The last night on record'}, ${esc(sv7Day(M.d))}</h2>
    <p>${L.join(' ')}</p>
    ${late?`<p class="err" role="alert">Last night has not been recorded.${portalOk('admin-watch')?' <a href="#admin-watch" data-act="go" data-v="admin-watch">See the alert</a>':''}</p>`:''}
    <p class="hint">${b.n>=5?`In brackets, a normal day: the middle one of the ${stN(b.n)} nights recorded from ${esc(sv7Day(b.from))} to ${esc(sv7Day(b.to))}. “More” and “fewer” are said only of a clear difference.`:`${b.n?`Only ${stN(b.n)} ${b.n===1?'night':'nights'} before it ${b.n===1?'is':'are'} on record`:'No night before it is on record'}: what is usual is said from five on.`} Days run in UTC.</p></section>`;
}
/* ── from a visitor to a nation (3) ── */
const SV7_STEP=[['open','Opened the game'],['look','Saw the front page'],['touch','Clicked, tapped or typed'],['go','Chose how to found a nation'],['found','Founded a nation']];
function sv7Visits(d,R){
  const V=(d.visits||[]).slice(-30);if(!V.length)return '<p class="hint">Counted from the release of this page on: the first figures come with the next new visitor. How many visitors came before, and how many of them founded a nation, is on the Overview tab.</p>';
  const sum=(w,k)=>V.reduce((s,x)=>s+(w==='a'?((x.c||{})[k]||0)+((x.m||{})[k]||0):(x[w]||{})[k]||0),0),all=k=>sum('a',k);
  let worst=null;SV7_STEP.forEach(([k,l],i)=>{if(!i)return;const p=all(SV7_STEP[i-1][0]),stop=Math.max(0,p-all(k));if(stop>0&&(!worst||stop>worst.n))worst={n:stop,p,l};});
  const cell=(w,k,i)=>{const n=sum(w,k),of=sum(w,'open'),b=i?sum(w,SV7_STEP[i-1][0]):0;return `<td class="num">${stN(n)} <span class="hint">${stPc(n,of)}</span></td><td class="num">${i?stN(Math.max(0,b-n)):'–'}</td>`;};
  const way=(l,a,b)=>`<tr><td>${l}</td><td class="num">${stN(all(a))}</td><td class="num">${stN(all(b))}</td><td class="num">${stPc(all(b),all(a))}</td></tr>`,days=V.filter(x=>((x.c||{}).open||0)+((x.m||{}).open||0)>0);
  return `<p class="hint">First visits since ${esc(sv7Day(V[0].d))}${V.length===30?' (the last 30 days)':''}, each filed under the day it began. Only totals are kept, never who; a visitor who comes back another day to found a nation is not in the last step.${worst&&all('open')>=20?` Most stop before “${esc(worst.l)}”: ${stN(worst.n)} of the ${stN(worst.p)} who got as far.`:''}</p>
    <div class="adst-rows">${SV7_STEP.map(([k,l])=>stBar(l,all(k),all('open'))).join('')}</div>
    ${stTbl([['Step'],['Computers',1],['Stopped before it',1],['Phones and tablets',1],['Stopped before it',1]],SV7_STEP.map(([k,l],i)=>`<tr><td>${l}</td>${cell('c',k,i)}${cell('m',k,i)}</tr>`))}
    <h3 class="help-h3">Which way they took</h3>${stTbl([['Way'],['Chose it',1],['Founded a nation',1],['Share',1]],[way('Quick Found, on the front page','quick','fq'),way('The full founding form','form','ff')])}
    <p class="hint sv7-g">${stN(all('region'))} ${all('region')===1?'visitor':'visitors'} chose another region than the one offered.</p>
    ${days.length>1?`<div class="adst-grid">${stCols('New visitors who founded a nation','Of the first visits that began that day, the share that ended with a nation. ◆ marks a day with a development news post.',days.map(x=>{const o=((x.c||{}).open||0)+((x.m||{}).open||0);return [stDay(x.d),Math.round((((x.c||{}).found||0)+((x.m||{}).found||0))/o*1000)/10,R[x.d]];}),'per cent')}</div>`:''}`;
}
/* ── the first day against a week later (5) ── */
const ST_FIRST={topics2:'Decided edicts on two subjects or more',topics4:'Decided edicts on four subjects or more',claim:'Claimed land',build:'Started a building',exp:'Sent an expedition',desk:'Finished a daily desk task',brief:'Answered a daily briefing',market:'Traded at the Bureau’s market',cache:'Dug up a survey cache',trade:'Offered or signed a trade',letter:'Wrote to another nation',peep:'Posted on the Flock',ally:'Founded or joined an alliance',vote:'Voted in the Assembly',spy:'Sent a spy',design:'Changed its look in Customise',certamen:'Entered or voted in Certamen',riddle:'Solved the riddle of the week',pmap:'Opened the Map',pregion:'Opened the Region page',pnation:'Opened its Nation page',pcustom:'Opened Customise',pshop:'Opened the Shop',pachs:'Opened Achievements',phelp:'Opened Help'};
const SV7_FEW=10;
function sv7First(d){
  const F=d.first;if(!F)return '<p class="hint">Refresh to compare the first days.</p>';
  if(!F.of)return '<p class="hint">No nation founded in the last sixty days is a week old yet.</p>';
  const rows=Object.keys(ST_FIRST).filter(k=>F.k[k]).map(k=>{const [n,s]=F.k[k],m=F.of-n,t=F.stayed-s;return {k,n,s,m,t,few:n<SV7_FEW||m<SV7_FEW,x:n&&m?Math.round((s/n-t/m)*100):0};}).filter(r=>r.n);
  const row=r=>`<tr><td>${esc(ST_FIRST[r.k])}</td><td class="num">${stN(r.n)} <span class="hint">${stPc(r.n,F.of)}</span></td><td class="num">${stPc(r.s,r.n)}</td><td class="num">${stPc(r.t,r.m)}</td><td class="num"><b>${r.m?`${r.x>0?'+':''}${stN(r.x)}`:'–'}</b></td></tr>`;
  const head=[['On its first day the nation…'],['Nations',1],['Of these, stayed',1],['Of the others, stayed',1],['Points more',1]],by=(a,b)=>b.x-a.x||b.n-a.n,good=rows.filter(r=>!r.few).sort(by),few=rows.filter(r=>r.few).sort(by);
  return `<p class="hint">Of the ${stN(F.of)} nations founded between a week and sixty days ago, ${stN(F.stayed)} (${stPc(F.stayed,F.of)}) were still played a week after founding. For each thing a nation can do in its first 24 hours: how many of those that did it stayed, beside those that did not. It shows what goes together, not what makes players stay: someone who likes the game also does more.</p>
    <h3 class="help-h3">How much they did on the first day</h3><div class="adst-rows">${F.by.filter(b=>b[2]).map(([a,b,n,s])=>stBar(b>=Object.keys(F.k).length?`${a} things or more, of those below`:`${a} to ${b} things`,s,n,` of ${stN(n)} stayed`)).join('')}</div>
    <h3 class="help-h3">What they did</h3>${good.length?stTbl(head,good.map(row)):`<p class="hint">Nothing was done by ${SV7_FEW} nations and left by ${SV7_FEW} others yet.</p>`}
    ${few.length?stFold(`Too few to tell (${stN(few.length)}): fewer than ${SV7_FEW} nations did it, or fewer than ${SV7_FEW} did not`,stTbl(head,few.map(row))):''}`;
}
/* ── the storehouses (11) ── */
const SV7_SIZE={all:'Every size',small:'Small (under 500 hexes)',medium:'Medium (500 to 1,999)',large:'Large (2,000 to 4,999)',huge:'Huge (5,000 or more)'};
function sv7Stocks(d,R){
  const S_=d.stk;if(!S_)return '<p class="hint">Refresh to see the storehouses.</p>';if(!S_.all)return '<p class="hint">No nation played here this week.</p>';
  const have=Object.keys(SV7_SIZE).filter(k=>S_[k]),z=S_[SV7.size]?SV7.size:'all',P=S_[z],res=RES.includes(SV7.res)?SV7.res:'food',nm=r=>esc(RES_INFO[r][0]);
  const bar=r=>{const [full,low]=P[r],pc=n=>(n/P.n*100).toFixed(1);return `<div class="adst-row sv7-r"><span class="adst-l">${nm(r)}</span><span class="sv7-b" role="img" aria-label="${stPc(low,P.n)} nearly empty, ${stPc(P.n-full-low,P.n)} in between, ${stPc(full,P.n)} full">${[['lo',low],['mid',P.n-full-low],['hi',full]].filter(x=>x[1]>0).map(([c,n])=>`<i class="${c}" style="width:${pc(n)}%"></i>`).join('')}</span><span class="adst-v">${stN(P[r][2])} <span class="hint">held</span></span></div>`;};
  const H=d.history.filter(h=>h.stk&&h.stk.all&&h.stk.all.n),col=i=>H.map(h=>[stDay(h.d),Math.round(h.stk.all[res][i]/h.stk.all.n*1000)/10,R[h.d]]);
  return `${stSec('How full the storehouses are',`The ${stN(S_.all.n)} nations that played this week, each as its last save left it. Full: 95% of its room or more, so what it makes is lost. Nearly empty: under a tenth of its room.`,
    `<div class="adin-chips" role="group" aria-label="Size of the nation">${have.map(k=>`<button type="button" class="btn ghost small" data-act="sv7-size" data-v="${k}" aria-pressed="${k===z}">${esc(SV7_SIZE[k])} · ${stN(S_[k].n)}</button>`).join('')}</div>
    <p class="sv7-key"><span><i class="lo"></i>Nearly empty</span><span><i class="mid"></i>In between</span><span><i class="hi"></i>Full</span></p>
    <div class="adst-rows">${RES.map(bar).join('')}</div>
    <p class="hint sv7-g">Held: the median nation’s stock. The median room is ${stN(P.cap)} of each resource. A Warehouse in a captured city is not counted, so a few nations at war look fuller than they are.</p>
    ${stTbl([['Share full · nearly empty'],...have.map(k=>[esc(SV7_SIZE[k].replace(/ \(.*/,'')),1])],RES.map(r=>`<tr><td>${nm(r)}</td>${have.map(k=>`<td class="num sv7-nw">${stPc(S_[k][r][0],S_[k].n)} · ${stPc(S_[k][r][1],S_[k].n)}</td>`).join('')}</tr>`))}`)}
    ${stSec('Night by night',`Recorded every night from this page’s release on. Upgrades came to cost food just before that, on 27 December 2026, so there is no “before” to hold it against; how it goes on from there shows here. ◆ marks a day with a development news post.`,
    `<div class="adst-pick"><div class="field"><label for="sv7-res">Resource</label><select class="input" id="sv7-res">${RES.map(r=>`<option value="${r}"${r===res?' selected':''}>${nm(r)}</option>`).join('')}</select></div></div>
    ${H.length>1?`<div class="adst-grid">${stCols('Full',`The share of the week’s nations whose room for ${RES_INFO[res][0].toLowerCase()} was full.`,col(0),'per cent')}${stCols('Nearly empty',`The share with under a tenth of their room for ${RES_INFO[res][0].toLowerCase()} filled.`,col(1),'per cent')}</div>`:`<p class="hint">The chart starts once two nights are recorded${H.length?` (the first was ${esc(sv7Day(H[0].d))})`:''}.</p>`}`)}`;
}
/* ── the newer features (18) ── */
function sv7Use(d){
  const U=d.use;if(!U)return '<p class="hint">Refresh to see the newer features.</p>';if(!U.of)return '<p class="hint">No nation played here this month.</p>';
  const nights=d.history.filter(h=>h.use).slice(-7),day=k=>{if(!nights.length)return null;return Math.round(nights.reduce((s,h)=>s+(h.use[k]||0),0)/nights.length*10)/10;},wk=U.nights>=7;
  const L=Object.keys(ST_USE).filter(k=>U.k[k]).sort((a,b)=>U.k[b].tried-U.k[a].tried);
  return `<p class="hint">Of the ${stN(U.of)} nations that played this month: how many ever tried each, did it more than once, used it in the last week, and still used it a week or more after their first time. The last three are counted night by night${U.since?` since ${esc(sv7Day(U.since))}`:', from the first night after this page’s release'}${U.since&&!wk?`, so the week fills up until ${esc(sv7Day(new Date(Date.parse(U.since)+7*DAY).toISOString().slice(0,10)))}`:''}; “came back” counts only nations whose first time was after that day.</p>
    ${stTbl([['Part of the game'],['Tried it',1],['More than once',1],['This week',1],...(ADMST.reg?[]:[['Nations a day',1]]),['Came back a week later',1]],L.map(k=>{const u=U.k[k],a=day(k);return `<tr><td>${esc(ST_USE[k])}</td><td class="num">${stN(u.tried)} <span class="hint">${stPc(u.tried,U.of)}</span></td><td class="num">${u.tried?`${stN(u.again)} <span class="hint">${stPc(u.again,u.tried)}</span>`:'–'}</td><td class="num">${u.wk==null?'–':stN(u.wk)}</td>${ADMST.reg?'':`<td class="num">${a==null?'–':stN(a)}</td>`}<td class="num">${u.old?`${stPc(u.back,u.old)} <span class="hint">${stN(u.back)} of ${stN(u.old)}</span>`:'–'}</td></tr>`;}))}
    <p class="hint sv7-g">An embassy counts once more for each stage built, Par Pari for each match. “Customise” is every change of design.${ADMST.reg?'':' “Nations a day” is the mean of the last seven nights.'}</p>`;
}
ST_TABS.splice(ST_TABS.findIndex(t=>t[0]==='content')+1,0,['stocks','Stocks']);
Object.assign(ST_GLOSSARY,{
  nights:'world.nights: the nightly record. last = the last night counted (d the UTC day, at when), est = nights that were missed and rebuilt later from the nations’ own records (history entries with est: true count at least so many; an action that is null there, or a missing dec1, can no longer be told), miss = nights missing, late = last night’s is overdue.',
  mor:'world.mor: the morning summary (functions/stats-morning.js). f.<figure> = [last night, a normal day (the median of up to 14 nights before) or null, 1 more / 0 as usual / -1 fewer]; up, down = what stood out.',
  visits:'world.visits: first visits by the day they began, c computers and m phones and tablets: open, look (front page), touch, go (chose Quick Found or the form), region, quick, form, found, fq (through Quick Found), ff (through the form). Totals only.',
  first:'world.first: nations founded 7 to 60 days ago (of), those still played a week after founding (stayed); k.<thing done in the first 24 hours> = [nations, of them stayed]; by = [things done from, to, nations, stayed].',
  stk:'world.stk: storehouses of the nations played in the last 7 days, for all and by size (hexes: small under 500, medium, large from 2,000, huge from 5,000): n nations, cap the median room, <resource> = [full, nearly empty, median held]. history[].stk.all is the same night by night.',
  use:'world.use: newer features among the month’s nations: tried, again (more than once), wk (last 7 days), old (first used a week ago or more, since the ledger began), back (of old, still used a week or more after the first time). history[].use = nations that used each that day.',
});
AW_KINDS.push(['stats','Statistics']);
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act="sv7-size"]');if(el&&portalOk('admin-stats')){SV7.size=el.dataset.v;render();}});
document.addEventListener('change',e=>{if(e.target.id==='sv7-res'&&portalOk('admin-stats')){SV7.res=e.target.value;render();}});
/*@lazy-end*/

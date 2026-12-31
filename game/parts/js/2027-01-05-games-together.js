/* ───────── the Games, round five: hosting together, personal bests and the Underdog medal ─────────
   The owner's picks 5 and 17 of 31 Dec 2026 (docs/games.md), all from GAMES_V5 (the week of Mon 11 Jan 2027):
   - two allied nations may host together. Each makes its own bid; one asks the other (bid.co: the ally's id, bid.ct: when)
     and the other agrees by naming it back. Both names set before the week begins make the two bids one, with their
     strengths added. The stronger of the two leads: the Games are held in its capital, with its national sport, mascot and
     swap. The two share what one host gets: half the home points each, half of what hosting brings, and half the cost
     (half of each stake comes back). They must be allies, of any kind, when they agree; after that the agreement stands
     until one of them ends it, so every page and the server read the same from the bids alone;
   - personal bests: a team's best score in each event (games.pb {event: [score, week, the best before it]}), kept from the
     nation's first settled week on, with the weeks before it still in its record counted in. Beating one makes the people
     happier, so a team that never sees a podium still has something to win;
   - the Underdog medal: every week, among the player nations in the smaller half by population, to the team whose average
     place is furthest above its place by size. It is not one of the medals of the table; games.ud counts them. */
const G5_PB_HAPPY=0.5,G5_PB_MAX=2,G5_UD_HAPPY=1.5,G5_UD_MIN=4;
const g5On=e=>e>=GAMES_V5;
/* ── the record's new fields, cleaned (normGames and every reader) ── */
function g5BidClean(b,o){const id=g4Id(b.co);if(id&&o.e>=GAMES_V5){o.co=id;o.ct=typeof b.ct==='number'&&isFinite(b.ct)?b.ct:0;}return o;}
function g5PbClean(v){
  if(!v||typeof v!=='object')return null;const o={},num=(x,m)=>typeof x==='number'&&isFinite(x)&&x>=0?Math.min(m,Math.round(x*10)/10):null;
  for(const k of Object.keys(GAME_EVENTS)){const b=g4Own(v,k)&&Array.isArray(v[k])?v[k]:null,s=b&&num(b[0],300);if(s==null||!Number.isInteger(b[1]))continue;o[k]=[s,b[1]];const was=num(b[2],300);if(was!=null)o[k].push(was);}
  return Object.keys(o).length?o:null;
}
function g5GamesClean(g,o){const pb=g5PbClean(g.pb),ud=Math.floor(+g.ud);if(pb)o.pb=pb;if(ud>0)o.ud=Math.min(9999,ud);return o;}

/* ── hosting together ── */
/* the bids for week e with each agreed pair as one: the stronger bid, both strengths, and co the other of the two */
function g5Pairs(e,L){
  if(!GWK||!g5On(e))return L.map(b=>({...b,co:null}));
  const by=new Map(L.map(b=>[b.id,b])),done=new Set(),out=[];
  for(const b of L){if(done.has(b.id))continue;done.add(b.id);const c=b.co&&b.co!==b.id?by.get(b.co):null;
    if(!c||c.co!==b.id){out.push({...b,co:null});continue;}
    done.add(c.id);const first=b.s>c.s||b.s===c.s&&(b.t<c.t||b.t===c.t&&b.id<c.id),A=first?b:c,B=first?c:b;
    out.push({...A,s:A.s+B.s,s0:A.s,t:Math.min(A.t,B.t),co:{id:B.id,n:B.n,s:B.s,me:B.me}});}
  return out;
}
/* this nation bids together with an ally that leads (its bid is the stronger) */
const g5Led=L=>L.some(b=>b.co&&b.co.me);
/* the player nations this one shares an alliance with, of any kind */
function g5Allies(){
  const me=myId(),out=new Map();
  for(const A of alliancesOf(me))for(const id of A.members)if(id!==me&&!NPC_SET.has(id)&&!out.has(id)){const X=findNation(id);if(X&&X.n&&!X.npc)out.set(id,X.n);}
  return out;
}
/* the allies whose bid for week e asks this nation to host with them, the first to ask first: [{id, n, b}] */
function g5Asks(e){
  if(!g5On(e))return [];const me=myId();let al=null;const out=[];
  for(const x of allNations()){if(x.npc||x.me)continue;const b=c3MyBid(x.n,e);if(b&&b.co===me&&b.t<edStart(e)&&(al||(al=g5Allies())).has(x.id))out.push({id:x.id,n:x.n,b});}
  return out.sort((a,b)=>a.b.ct-b.b.ct);
}
/* the Host section: who to bid with, what an ally asks, or how the joint bid stands */
function g5CoHTML(n,e,mine,L,st){
  if(!g5On(e))return '';const J=mine&&L.find(b=>b.co&&(b.me||b.co.me)),asks=g5Asks(e),nm=x=>esc(x.name);
  const box=(h,t,a)=>`<div class="g5-co" role="group" aria-labelledby="g5-co-h" id="g5-co"><p class="lbl" id="g5-co-h">${h}</p>${t}${a?`<div class="row">${a}</div>`:''}</div>`;
  if(J){const O=J.me?J.co:J;
    return box('Hosting together',`<p>You and <b>${nm(O.n)}</b> bid together with strength <b>${J.s}</b> (${mine.s} from you, ${J.me?O.s:J.s0} from ${nm(O.n)}). If you win, each team gets ${gmHomePts({id:'a',co:{id:'b'}},'a')} home points in every event, you share the crowds, and half of each stake comes back.</p><p class="hint">${J.me?`Your bid is the stronger, so the Games would be in ${esc(n.capital)}, with your mascot and your swap.`:`${nm(O.n)} has the stronger bid, so the Games would be in ${esc(O.n.capital)}, with its mascot and its swap.`}</p>`,
      `<button type="button" class="linkish small" data-act="g5-co-end">End the joint bid</button>`);}
  let out='';const miss=mine?[]:lacking(BID_COST,st),can=mine||canFeature(n,'host');
  if(asks.length)out+=box('Hosting together',asks.map(a=>`<p><b>${nm(a.n)}</b> asks you to host ${esc(edName(e))} together. Its bid has strength ${a.b.s}${mine?`, yours ${mine.s}`:''}.</p>`).join(''),
    can?asks.map(a=>`<button type="button" class="btn small-btn" data-act="g5-co-yes" data-id="${esc(a.id)}"${miss.length?' disabled':''}>${mine?`Bid together with ${nm(a.n)}`:`Join ${nm(a.n)} · ${esc(costText(BID_COST))}`}</button>`).join(''):`<span class="hint">Hosting unlocks at ${fmtPopShort(featureAt('host'))} people.</span>`);
  if(!mine)return out;
  if(mine.co){const X=findNation(mine.co);return out+(asks.length?'':box('Hosting together',`<p>You asked <b>${esc(X&&X.n?X.n.name:'an ally')}</b> to host with you. Your bids count together once it agrees, before this week’s Games end.</p>`,`<button type="button" class="linkish small" data-act="g5-co-end">Take the question back</button>`));}
  if(asks.length)return out;
  const al=[...g5Allies()].sort((a,b)=>String(a[1].name).localeCompare(String(b[1].name)));
  return out+box('Host together with an ally',al.length?`<p class="hint">Your strengths are added. If you win, you share the home points, the crowds and the cost.</p><div class="row gm-sw-row"><div class="field"><label for="g5-co-t">Ally</label><select class="input" id="g5-co-t">${al.map(([id,x])=>`<option value="${esc(id)}">${nm(x)}${c3MyBid(x,e)?' (has bid)':''}</option>`).join('')}</select></div><button type="button" class="btn ghost small-btn" data-act="g5-co-ask">Ask to host together</button></div>`:'<p class="hint">Two allied players can bid together: their strengths are added, and they share the home points, the crowds and the cost. You have no player allies yet.</p>','');
}
function g5CoSet(id){
  const now=Date.now(),e=edOf(now)+1;if(!g5On(e)||OBS)return;
  if(id&&!g5Allies().has(id)){S.gamesMsg='You can only host together with an ally.';render();return;}
  const X=id?findNation(id):null,yes=!!id&&g5Asks(e).some(a=>a.id===id);
  if(id&&!c3MyBid(S.nation,e)){if(!yes)return;placeBid();if(!c3MyBid(S.nation,e))return;}
  const n=clone(S.nation),b=c3MyBid(n,e);if(!b)return;const had=b.co;
  if(id){b.co=id;b.ct=now;}else{delete b.co;delete b.ct;}
  commit(n);S.gamesMsg='';render();
  const f=document.querySelector('#g5-co button');if(f)try{f.focus({preventScroll:true});}catch(x){}
  if(id||had)toast(id?yes?`${n.name} and ${X.n.name} now bid together to host ${edName(e)}.`:`${X.n.name} has been asked to host ${edName(e)} with you.`:'Your bid stands alone again.');
}
document.addEventListener('click',ev=>{
  const b=ev.target&&ev.target.closest&&ev.target.closest('[data-act^="g5-"]');if(!b||!S.nation||OBS)return;const a=b.dataset.act;
  if(a==='g5-co-ask'){const s=document.getElementById('g5-co-t');if(s&&s.value)g5CoSet(s.value);}
  else if(a==='g5-co-yes')g5CoSet(b.dataset.id);
  else if(a==='g5-co-end')g5CoSet('');
});
/* the bell: an ally asks, or has agreed */
NOTIF_SOURCES.push((n,now)=>{
  const e=edOf(now)+1,out=[],my=c3MyBid(n,e);if(!g5On(e)||S.mode==='local')return out;
  for(const a of g5Asks(e)){const agreed=!!(my&&my.co===a.id);if(agreed&&!(a.b.ct>my.ct))continue;
    out.push({t:a.b.ct,k:'cohost',kl:'Games',go:'games',txt:agreed?`${a.n.name} agreed to host ${edName(e)} with you.`:`${a.n.name} asks you to host ${edName(e)} together.`});}
  return out;
});

/* ── the Underdog medal ── */
/* week e's standings by how far each team is above its size: rows only of the player teams in the smaller half
   [{p, size: place by population, avg: average place}], best first; n teams in all; top: the winner, or none */
function g5Underdog(e,parts,res,evs,t){
  if(!GWK||!g5On(e))return null;
  const T=parts.filter(p=>!p.dq).map(p=>({p,pop:popNow(p.n,t),s:0,c:0})),by=new Map(T.map(x=>[x.p.id,x]));if(T.length<G5_UD_MIN)return null;
  for(const ev of evs)res[ev].forEach((r,i)=>{const x=by.get(r.p.id);if(x){x.s+=i+1;x.c++;}});
  T.sort((a,b)=>b.pop-a.pop||(a.p.id<b.p.id?-1:1));
  return g5UdRead(T.length,T.map((x,i)=>({p:x.p,size:i+1,avg:x.c?Math.round(x.s/x.c*10)/10:T.length})).filter(r=>!r.p.npc&&r.size>T.length/2));
}
const g5Lift=r=>Math.round((r.size-r.avg)*10)/10;
function g5UdRead(n,rows){const L=rows.slice().sort((a,b)=>g5Lift(b)-g5Lift(a)||b.size-a.size);return {n,rows:L,top:L[0]&&g5Lift(L[0])>0?L[0]:null};}
const G5_UD_SVG='<svg class="g5-udi" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h4l1.5 6-3.6 1.6zM17 2h-4l-1.5 6 3.6 1.6z" fill="#2F6F8F"/><circle cx="12" cy="15" r="7" fill="#5FB3A1"/><path d="M12 10.6l4 4.4h-2.4v3.6h-3.2V15H8z" fill="#fff"/></svg>';
/* "14th by population, 6.2 on average" */
const g5UdWords=r=>`${ordinal(r.size)} by population, ${r.avg.toFixed(1)} on average`;
/* this week's section: who leads, and where this nation stands */
function g5UdHTML(R,id,away){
  const U=R&&R.ud;if(!U)return '';const me=U.rows.find(r=>r.p.id===id),i=U.rows.indexOf(me),in0=R.parts.some(p=>p.id===id&&!p.dq);
  return `<section class="section g5-ud" id="g5-ud"><h2 class="h2">${G5_UD_SVG} The Underdog medal</h2><p class="hint">For the smaller half of the ${U.n} teams, by population. It goes to the player’s team that finishes furthest above its size: its average place in the week’s events against its place by population. It brings ${G5_UD_HAPPY} happiness and does not count in the medal table.</p>
    ${OBS||away?'':`<p>${me?`Your nation is ${ordinal(me.size)} of ${U.n} by population, and your team averages place <b>${me.avg.toFixed(1)}</b> so far${g5Lift(me)>0?`: ${ordinal(i+1)} in the running`:', not above its size yet'}.`:in0?'Your nation is in the larger half, so this medal is not for your team.':''}</p>`}
    ${U.top?`<ol class="pod">${U.rows.filter(r=>g5Lift(r)>0).slice(0,3).map((r,k)=>`<li><span class="medal g5-n">${k+1}</span><span class="pod-n">${r.p.id===id?'<b>'+esc(r.p.n.name)+'</b>':esc(r.p.n.name)} <span class="hint">${g5UdWords(r)}</span></span><span class="pod-v">+${g5Lift(r).toFixed(1)}</span></li>`).join('')}</ol>`:'<p class="hint">No team is above its size so far.</p>'}</section>`;
}
/* last week's winner, as a podium card */
function g5LastHTML(R,id){const w=R&&R.ud&&R.ud.top;return w?`<div class="podc g5-udc"><p class="lbl-h">${G5_UD_SVG} The Underdog medal</p><p><b>${esc(w.p.n.name)}</b>${w.p.id===id?' (you)':''}</p><p class="hint">${cap1(g5UdWords(w))}</p></div>`:'';}
function g5CabHTML(n){const k=(n.games&&n.games.ud)||0;return k?`<p class="g5-cab">${G5_UD_SVG} ${k===1?'One Underdog medal':k+' Underdog medals'}, for finishing above ${esc(n.name)}’s size.</p>`:'';}
const g5ChatRes=R=>R&&R.ud&&R.ud.top?` The Underdog medal: ${esc(R.ud.top.p.n.name)}.`:'';
function g5Dsp(C,out,q,R,G){
  const w=R.ud&&R.ud.top;if(!w)return;const N=dspClean(w.p.n.name,40);
  out.push({k:'gun:'+q,t:C.from,sec:'sport',kick:'The Games',w:6,h:dspPick([`${N} takes the Underdog medal`,`Small team, long shadow: ${N} at ${G}`,`${N} finishes far above its size`],C.no,'gun'),
    b:`${N}, ${ordinal(w.size)} of ${R.ud.n} teams by population, finished ${G} with an average place of ${w.avg.toFixed(1)} and takes the Underdog medal. ${dspPick(['Its coach thanked everybody who had not been paying attention.','Larger nations have asked to see the training schedule.','The team bus is said to have been too small for the medal’s box.'],C.no,'gunb')}`,who:[w.p.id],go:'games'});
}

/* ── personal bests ── */
/* the best score of each event in the weeks before e that the record still holds */
function g5Seed(n,e,id){
  const o={};for(const q of (n.games.en||[]).filter(q=>q.e<e&&!q.bo).sort((a,b)=>a.e-b.e))try{
    const R=gamesResults(q.e);for(const ev of R.evs){const r=R.res[ev].find(r=>r.p.id===id);if(r&&(!o[ev]||r.v>o[ev][0]))o[ev]=[r.v,q.e];}}catch(x){}
  return o;
}
/* once week R.e is claimed: its scores against the bests, and the Underdog medal (claimGames, inside commit) */
function g5Claim(n,en,R,id,notes){
  if(!R||!g5On(R.e))return;const g=n.games,got=[];let happy=0;
  if(!g.pb)g.pb=g5Seed(n,R.e,id);
  for(const ev of R.evs){const r=R.res[ev].find(q=>q.p.id===id);if(!r)continue;const b=g.pb[ev];
    if(!b)g.pb[ev]=[r.v,R.e];else if(r.v>b[0]){got.push(ev);g.pb[ev]=[r.v,R.e,b[0]];}}
  if(got.length){happy+=G5_PB_HAPPY*Math.min(G5_PB_MAX,got.length);notes.push(`Your team beat its personal best in the ${list(got.map(ev=>evName(ev,R.host)))} at ${edName(R.e)}.`);}
  const w=R.ud&&R.ud.top;if(w&&w.p.id===id){g.ud=(g.ud||0)+1;happy+=G5_UD_HAPPY;notes.push(`Your team won the Underdog medal at ${edName(R.e)}: ${g5UdWords(w)}.`);}
  if(happy)applyEffects(n,{happy});
}
const g5EvNm=ev=>ev==='national'?'National sport':GAME_EVENTS[ev].n;
/* an event's best beside its name this week */
function g5BestTag(n,ev){const b=n&&n.games&&n.games.pb&&n.games.pb[ev];return b&&!OBS&&!g5Hide(b[1])?`<span class="hint g5-pb">Your best: <b class="num">${b[0].toFixed(1)}</b></span>`:'';}
/* a best set last week stays quiet until the ceremony has been watched, like every result */
const g5Hide=e=>e===edOf(Date.now())-1&&!gcerSeen(e);
/* the bests, event by event; hide: the week whose results are not to be shown yet */
function g5BestsHTML(n,hide){
  if(!g5On(edOf(Date.now())))return '';const pb=(n.games&&n.games.pb)||{};
  const rows=GEV_KS.filter(ev=>pb[ev]).map(ev=>{const b=pb[ev],h=b[1]===hide;if(h&&b[2]==null)return '';return `<li><span>${esc(g5EvNm(ev))}</span><span class="hint">${h?'':esc(cap1(edName(b[1])))}</span><span class="num">${(h?b[2]:b[0]).toFixed(1)}</span></li>`;}).filter(Boolean);
  return `<section class="section" id="g5-bests"><h2 class="h2">Your personal bests</h2><p class="hint" style="margin-bottom:10px">Your team’s best score in each event. Beating one brings ${G5_PB_HAPPY} happiness, for at most ${gmNumW(G5_PB_MAX)} events a week.</p>${rows.length?`<ul class="g5-bl">${rows.join('')}</ul>`:'<p class="hint">Your first bests are noted when this week’s Games end.</p>'}</section>`;
}
/* the ceremony: the Underdog medal and the bests this team beat */
function g5CerHTML(R,e,me,n,home,k){
  if(!R||!g5On(e))return '';let out='';const w=R.ud&&R.ud.top;
  if(w)out+=`<section class="g4-cnv g5-cud" style="--d:${k}"><h3>${G5_UD_SVG} The Underdog medal</h3><p class="g4-cw">${gcerFlag(w.p.n)}<span>${w.p.id===me?'<b>'+esc(w.p.n.name)+'</b>':esc(w.p.n.name)}: ${g5UdWords(w)}.</span></p></section>`;
  const pb=(n&&n.games&&n.games.pb)||{},li=home?[]:R.evs.filter(ev=>pb[ev]&&pb[ev][1]===e&&pb[ev][2]!=null).map(ev=>`<li><span>${esc(evName(ev,R.host))}</span><span class="hint">was ${pb[ev][2].toFixed(1)}</span><span class="num">${pb[ev][0].toFixed(1)}</span></li>`);
  if(li.length)out+=`<div class="gc-day" style="--d:${k+1}"><p class="lbl">${li.length===1?'A new personal best':'New personal bests'}</p><ul>${li.join('')}</ul></div>`;
  return out;
}
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.G5={G5_PB_HAPPY,G5_PB_MAX,G5_UD_HAPPY,G5_UD_MIN,g5Pairs,g5Underdog,g5UdRead,g5Asks,g5Allies,g5CoSet,g5PbClean,normGames,gamesBids,gamesHost,gamesResults,claimGames,gmIsHost,gmHomePts};}catch(e){}

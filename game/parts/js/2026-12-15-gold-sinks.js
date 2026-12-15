/* ───────── gold sinks (15 December 2026): an alliance's gold vault, and sponsoring the Games ─────────
   The owner picked ideas 13 and 14 of the gold sink list (gold-sink-ideas.md): every gold sink before these was a climb
   that ends, so gold piled up once a nation had climbed. Both of these take bars out of the game for good.
   · THE GOLD VAULT (13). Members give gold bars to their alliance: a pledge of k 'gold' on their own record (the alp
     hook in 0820 takes the bars, whole ones, at most AL_RULES.gold.give at a time), which the server's alDonate credits
     to the vault (au) and to the giver's row (dn[uid].au). Nothing takes bars out of the vault but a gilding, which the
     works officers buy a level at a time (alGild, AL_RULES.gild): the Gilded Banner, a gold edge and a slow sheen on
     the banner wherever it flies (alBanner), and the Gilded Hall, the seat at the head of the alliance page in gold, its
     trim, then its roofs, then its walls (alSeatSVG). The Treasury tab shows the vault, the gildings and every member
     who gave gold, most first.
   · SPONSORING THE GAMES (14). A nation offers gold bars to sponsor next week's Games and names one event the draw does
     not hold (games.spo [{e, g bars, t, ev}] on its own record, paid at once). When the week begins the biggest offer
     wins (the earliest of equal ones): its bars are spent, its flag and name head the Games page all week, and its
     event joins the programme (edEvents), or, when the host swapped that event in, the first free one in a fixed order.
     Every other offer comes back in full when the week begins (claimGames, games.spd the weeks settled). An offer can
     be raised and its event changed until then, never lowered or withdrawn. GSP_V: the first week a sponsor can hold,
     so no earlier edition's events or podiums change. */

/* ── the gold vault ── */
const AL_GILD_UI={banner:['Gilded Banner','A gold edge and a slow sheen on the alliance’s banner, wherever it flies: this page, the alliance lists, letters and the bell.'],
  hall:['Gilded Hall','The seat at the head of this page in gold: its trim at level 1, its roofs at level 2 and its walls at level 3.']};
const alGildAt=(D,k)=>{const G=AL_RULES.gild[k];return G&&D&&D.gd?clamp(Math.floor(num0(D.gd[k])),0,G.max):0;};
/* the members who gave gold, most first (the vault's own ledger: dn[uid].au) */
function alGoldDonors(D){return Object.entries((D&&D.dn)||{}).map(([id,v])=>({id,g:Math.floor(num0(v&&v.au))})).filter(o=>o.g>0).sort((a,b)=>b.g-a.g||(a.id<b.id?-1:1));}
const alBars=q=>`${fmt0(q)} gold ${q===1?'bar':'bars'}`;
function alVaultHTML(A){
  if(!A||!A.doc||!S.nation)return '';
  const D=A.doc,me=myId(),can=alMay(A,me,'works'),au=Math.floor(num0(D.au)),have=Math.floor(rareNow(S.nation,'gold')),mx=Math.min(AL_RULES.gold.give,have);
  const pend=alPending(A).filter(p=>p.k==='gold').reduce((s,p)=>s+num0(p.q),0),donors=alGoldDonors(D);
  const rows=Object.keys(AL_RULES.gild).map(k=>{const G=AL_RULES.gild[k],at=alGildAt(D,k),done=at>=G.max,cost=done?0:G.cost[at];
    return `<li class="al-pj al-gild${done?' done':''}" id="al-gild-${k}" tabindex="-1"><p class="al-pj-h">${resIco('gold','s')}<b>${esc(AL_GILD_UI[k][0])}</b>${G.max>1?`<span class="al-pj-l" aria-label="Level ${at} of ${G.max}">${Array.from({length:G.max},(_,i)=>`<i class="${i<at?'on':''}"></i>`).join('')}</span>`:''}</p><p class="hint">${esc(AL_GILD_UI[k][1])}</p>
      ${done?'<p class="al-pj-c">Gilded.</p>':`<p class="al-pj-c">${G.max>1?`Level ${at+1}: `:''}${alBars(cost)} from the vault${au<cost?` · ${alBars(cost-au)} short`:''}</p>${can?`<button type="button" class="btn sm" data-act="al-gild" data-v="${k}"${alBusy('alGild')}${au<cost?' disabled':''}>Gild</button>`:''}`}</li>`;}).join('');
  return `<section class="al-vault" aria-labelledby="al-vault-h"><h3 class="lbl-h dp-h3" id="al-vault-h">Gold vault</h3>
    <p class="al-vault-sum">${resIco('gold')}<span><b>${fmt0(au)}</b> gold ${au===1?'bar':'bars'} in the vault</span></p>
    <form class="al-give al-gold-give" id="al-gold-give" novalidate><label class="lbl-h" for="al-gold-q">Give gold</label><div class="name-row"><input class="input" id="al-gold-q" type="number" min="1" max="${Math.max(1,mx)}" step="1" inputmode="numeric" placeholder="Bars" value="${esc(String(AL.goldQ||''))}"><button class="btn" type="submit"${have<1?' disabled':''}>Give gold</button></div>
      <p class="hint">You hold ${alBars(have)}. Give up to ${AL_RULES.gold.give} at a time. Bars in the vault never come back out: they pay for the alliance’s gildings${can?'':`, which the ${esc(alWho(A,'works'))} chooses`}. Each bar earns the alliance as much renown as ${AL_RULES.gold.unit} materials would.${pend?` <b>On its way:</b> ${alBars(pend)}.`:''}</p></form>
    <ul class="al-gilds">${rows}</ul>
    ${donors.length?`<p class="hint al-donors al-gold-donors">Gold given: ${donors.slice(0,12).map(o=>`${esc(nameOf(o.id))} (${fmt0(o.g)})`).join(', ')}${donors.length>12?`, and ${donors.length-12} more`:''}.</p>`:'<p class="hint al-gold-donors">Nobody has given gold yet.</p>'}</section>`;
}
alTreasuryHTML=(f=>function(A){
  const h=f.apply(this,arguments);let v='';try{v=alVaultHTML(A);}catch(e){v='';}if(!v)return h;
  const i=h.indexOf('<h3 class="lbl-h dp-h3">Projects</h3>');return i<0?h+v:h.slice(0,i)+v+h.slice(i);
})(alTreasuryHTML);
function alGoldPledge(q,aid){
  const A=alById(aid)||alMine();if(!A||!A.srv||!S.nation||OBS)return false;
  const have=Math.floor(rareNow(S.nation,'gold'));q=Math.floor(Math.min(num0(q),have,AL_RULES.gold.give));
  if(!(q>0)){toast(have<1?'You have no gold bars to give.':'Give at least one gold bar.');return false;}
  const m=clone(S.nation);m._alp={k:'gold',q,a:A.id};commit(m);AL.goldQ='';AL.credit=Date.now()+9000;
  toast(`${alBars(q)} set aside for the vault of ${A.name}. The vault counts ${q===1?'it':'them'} once your nation has saved.`);render();
  const f=document.getElementById('al-gold-q');if(f)try{f.focus({preventScroll:true});}catch(e){}return true;
}
/* the banner, gilded: a gold edge round its pennant and a sheen (the outer span of a framed banner keeps its frame) */
alBanner=(f=>function(D,cls){const h=f.apply(this,arguments);try{if(D&&D.gd&&alGildAt(D,'banner')>=1)return h.replace('<span class="al-ban','<span class="al-ban al-gilt');}catch(e){}return h;})(alBanner);
/* the seat, gilded: its trim (1), its roofs (2) and its walls (3) in gold */
alSeatSVG=(f=>function(A){const h=f.apply(this,arguments);try{const l=alGildAt(A&&A.doc,'hall');if(l>=1)return h.replace('<svg class="al-seat ',`<svg class="al-seat als-gilt als-gilt-${l} `).replace(/aria-label="([^"]*)"/,(m,x)=>`aria-label="${x}, gilded ${['','in its trim','to its roofs','from its walls to its roofs'][l]}"`);}catch(e){}return h;})(alSeatSVG);
AL_LOG.gild=e=>{const [k,l]=String(e.x).split(':');return `${esc(nameOf(e.a))} gilded ${k==='hall'?`the hall${+l>1?' to level '+esc(l):''}`:'the banner'} with gold from the vault.`;};
AL_GLYPH.gild='M2 13l2.4-5.5h7.2L14 13zM5.2 7.5L6.3 4h3.4l1.1 3.5M8 1.5v1.2';
document.addEventListener('input',x=>{const t=x.target;if(t&&t.id==='al-gold-q')AL.goldQ=t.value;});
document.addEventListener('submit',x=>{
  if(!x.target||x.target.id!=='al-gold-give')return;x.preventDefault();
  alGoldPledge(Math.floor(+((document.getElementById('al-gold-q')||{}).value||AL.goldQ||0)));
});
document.addEventListener('click',x=>{
  const b=x.target&&x.target.closest&&x.target.closest('[data-act="al-gild"]');if(!b||!S.nation||OBS)return;
  const A=alMine(),k=b.dataset.v;if(!A||!A.srv||!Object.prototype.hasOwnProperty.call(AL_RULES.gild,k))return;
  alAct('alGild',{aid:A.id,g:k},r=>{const l=r.level||1;toast(k==='hall'?`The hall of ${A.name} is gilded${AL_RULES.gild.hall.max>1?` to level ${l}`:''}.`:`The banner of ${A.name} is gilded.`);
    const c=document.getElementById('al-gild-'+k);if(c)try{c.focus({preventScroll:true});}catch(e){}});
});

/* ── sponsoring the Games ── */
const GSP_V=50,GSP_MIN=5,GSP_MAX=200;
/* an event a sponsor may name for week e: one week e may draw, other than the national sport */
const gspEvOk=(k,e)=>gmEvOk(k)&&k!=='national'&&gmPool(e).includes(k);
/* the offers for week e made before it began, biggest first (the earliest of equal ones first) */
function gamesSponsors(e){
  const out=[],start=edStart(e);
  for(const x of allNations()){if(x.npc)continue;const q=((x.n.games&&x.n.games.spo)||[]).find(o=>o&&o.e===e);
    if(q&&q.t<start&&q.g>=GSP_MIN&&gspEvOk(q.ev,e))out.push({id:x.id,n:x.n,g:Math.min(GSP_MAX,Math.floor(q.g)),t:q.t,ev:q.ev,me:!!x.me});}
  return out.sort((a,b)=>b.g-a.g||a.t-b.t||(a.id<b.id?-1:1));
}
function gamesSponsor(e){return e>=GSP_V?gamesSponsors(e)[0]||null:null;}
/* the sponsor's event in week e, beside the events d it already holds: its pick, or the first free one in a fixed order */
function gspEventOf(e,d){
  const s=gamesSponsor(e);if(!s)return '';const free=gmPool(e).filter(k=>!d.includes(k));if(!free.length)return '';if(free.includes(s.ev))return s.ev;
  const r=rng(hash('gsp:'+e));for(let i=free.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[free[i],free[j]]=[free[j],free[i]];}return free[0];
}
/* the week's events as they stand without a sponsor (the draw, with the host's swap), and the sponsor's event in them */
const gspBase=edEvents;
function gspEvent(e){try{return gspEventOf(e,gspBase(e));}catch(x){return '';}}
edEvents=(f=>function(e){const d=f.apply(this,arguments);try{const k=gspEventOf(e,d);if(k)d.push(k);}catch(x){}return d;})(edEvents);
const gspMine=(n,e)=>((n&&n.games&&n.games.spo)||[]).find(o=>o&&o.e===e)||null;
/* the record keeps its offers and the weeks settled */
normGames=(f=>function(d){
  const out=f.apply(this,arguments);
  try{const g=d&&d.games&&typeof d.games==='object'?d.games:{};
    const sp=Array.isArray(g.spo)?g.spo.filter(o=>o&&Number.isInteger(o.e)&&Number.isInteger(o.g)&&o.g>=GSP_MIN&&o.g<=GSP_MAX&&typeof o.t==='number'&&isFinite(o.t)&&o.t>0&&gmEvOk(o.ev)&&o.ev!=='national').slice(-6).map(o=>({e:o.e,g:o.g,t:o.t,ev:o.ev})):[];
    if(sp.length)out.spo=sp;const spr=Array.isArray(g.spd)?g.spd.filter(Number.isInteger).slice(-20):[];if(spr.length)out.spd=spr;}catch(x){}
  return out;
})(normGames);
/* once a week has begun: the bars of a lost offer come back (gold's own hook banks them in this save) */
function gspClaim(n,now,notes){
  const g=n&&n.games;if(!g||!Array.isArray(g.spo)||!g.spo.length)return;
  const cur=edOf(now),id=myId();g.spd=Array.isArray(g.spd)?g.spd:[];
  for(const o of g.spo){if(!o||o.e>cur||g.spd.includes(o.e))continue;g.spd.push(o.e);const w=gamesSponsor(o.e);
    if(!w||w.id!==id){rareAdd(n,'gold',o.g);notes.push(`Your offer to sponsor ${edName(o.e)} was not the biggest, and your ${alBars(o.g)} came back.`);continue;}
    const k=gspEvent(o.e);
    notes.push(`${n.name} sponsors ${edName(o.e)}: your flag flies over the Games page all week${k&&GAME_EVENTS[k]?`, and the ${GAME_EVENTS[k].n} joins the programme`:''}.`);}
  g.spd=g.spd.slice(-20);
}
claimGames=(f=>function(n,now){const notes=f.apply(this,arguments)||[];try{gspClaim(n,now,notes);}catch(x){}return notes;})(claimGames);
gamesPending=(f=>function(n,now){if(f.apply(this,arguments))return true;try{const g=n&&n.games,cur=edOf(now);return !!(g&&Array.isArray(g.spo)&&g.spo.some(o=>o&&o.e<=cur&&!(g.spd||[]).includes(o.e)));}catch(x){return false;}})(gamesPending);
/* offering, raising and naming the event */
function gspSay(t){S.gamesMsg=t;render();return false;}
function gspFocus(id){const f=document.getElementById(id);if(f)try{f.focus({preventScroll:true});}catch(e){}}
function gspOffer(g,ev){
  const now=Date.now(),e=edOf(now)+1,n0=S.nation;if(!n0||OBS)return false;
  if(e<GSP_V)return gspSay('Sponsors can offer for the Games from '+edName(GSP_V)+'.');
  if(gspMine(n0,e))return gspSay('You have already offered to sponsor '+edName(e)+'.');
  g=Math.floor(num0(g));const have=Math.floor(rareNow(n0,'gold',now));
  if(!(g>=GSP_MIN))return gspSay(`An offer is ${alBars(GSP_MIN)} or more.`);
  if(g>GSP_MAX)return gspSay(`An offer is ${alBars(GSP_MAX)} at most.`);
  if(g>have)return gspSay(`You hold ${alBars(have)}.`);
  if(!gspEvOk(ev,e)||edDrawn(e).includes(ev))return gspSay('Choose an event the draw does not hold already.');
  const n=clone(n0);gamesEnter(n,now);n.games.spo=(Array.isArray(n.games.spo)?n.games.spo:[]).filter(o=>o&&o.e!==e).concat({e,g,t:now,ev}).slice(-6);rareAdd(n,'gold',-g);
  commit(n);S.gamesMsg='';S.gspG='';render();gspFocus('gsp-pick');
  toast(`${n.name} offers ${alBars(g)} to sponsor ${edName(e)}, with the ${GAME_EVENTS[ev].n}. The biggest offer when this week’s Games end wins; any other comes back in full.`);return true;
}
function gspRaise(by){
  const now=Date.now(),e=edOf(now)+1,n0=S.nation;if(!n0||OBS)return false;const o=gspMine(n0,e);if(!o)return false;
  by=Math.floor(num0(by));const have=Math.floor(rareNow(n0,'gold',now)),room=GSP_MAX-o.g;
  if(!(by>=1))return gspSay('Raise the offer by one gold bar or more.');
  if(room<1)return gspSay(`Your offer is at the most a sponsor can give, ${alBars(GSP_MAX)}.`);
  if(by>room)return gspSay(`Your offer can rise by ${alBars(room)} more.`);
  if(by>have)return gspSay(`You hold ${alBars(have)}.`);
  const n=clone(n0);gamesEnter(n,now);const m=gspMine(n,e);m.g+=by;rareAdd(n,'gold',-by);commit(n);S.gamesMsg='';S.gspR='';render();gspFocus(GSP_MAX-m.g>0?'gsp-r':'gsp-pick');
  toast(`Your offer to sponsor ${edName(e)} is now ${alBars(m.g)}.`);return true;
}
function gspPick(ev){
  const now=Date.now(),e=edOf(now)+1,n0=S.nation;if(!n0||OBS)return false;const o=gspMine(n0,e);if(!o||o.ev===ev)return false;
  if(!gspEvOk(ev,e)||edDrawn(e).includes(ev))return gspSay('Choose an event the draw does not hold already.');
  const n=clone(n0);gamesEnter(n,now);gspMine(n,e).ev=ev;commit(n);S.gamesMsg='';render();gspFocus('gsp-pick');toast(`If your offer wins, the ${GAME_EVENTS[ev].n} joins ${edName(e)}.`);return true;
}
/* the page: this week's sponsor under the opening ceremony, its event marked, and the offers for next week */
function gspNowHTML(e){
  const s=gamesSponsor(e);if(!s)return '';let fl='';try{fl=flagSVG(s.n.flag,'Flag of '+s.n.name);}catch(x){fl='';}
  const k=gspEvent(e);
  return `<section class="gsp-now" aria-labelledby="gsp-now-h"><div class="gsp-fl">${fl}</div><div><p class="eyebrow">Official sponsor</p>
    <h2 class="gsp-t" id="gsp-now-h">${s.me?`<b>${esc(s.n.name)}</b> (you)`:esc(s.n.name)}</h2>
    <p class="muted">${esc(cap1(edName(e)))} are sponsored by ${esc(s.n.name)}, for ${alBars(s.g)}${k&&GAME_EVENTS[k]?`, who added the ${esc(GAME_EVENTS[k].n)} to the programme`:''}.</p></div></section>`;
}
function gspEvTag(e,ev){return ev&&gspEvent(e)===ev?`<span class="pill gsp-pill">Sponsor’s pick</span>`:'';}
function gspNextHTML(e){
  const n=S.nation,now=Date.now(),nx=e+1;if(nx<GSP_V)return '';
  const offers=gamesSponsors(nx),mine=gspMine(n,nx),have=Math.floor(rareNow(n,'gold',now)),drawn=edDrawn(nx);
  const free=gmPool(nx).filter(k=>!drawn.includes(k)),opt=v=>free.map(k=>`<option value="${k}"${k===v?' selected':''}>${esc(GAME_EVENTS[k].n)}</option>`).join('');
  const list=offers.length?`<ul class="bids gsp-offers">${offers.slice(0,8).map((o,i)=>`<li><span>${i===0?'<span class="pill up">Leading</span> ':''}${o.me?'<b>'+esc(o.n.name)+'</b>':esc(o.n.name)}<span class="hint"> · the ${esc(GAME_EVENTS[o.ev].n)}</span></span><span>${alBars(o.g)}</span></li>`).join('')}</ul>`:'<p class="hint">No offers yet.</p>';
  let tools='';
  if(OBS)tools='';
  else if(mine){const room=GSP_MAX-mine.g;tools=`<p>Your offer: <b>${alBars(mine.g)}</b>${offers[0]&&offers[0].me?', leading':''}.</p>
    <div class="row gsp-row"><label class="field"><span class="cz-flab">Your event</span><select class="input" id="gsp-pick">${opt(mine.ev)}</select></label>
    ${room>0?`<label class="field"><span class="cz-flab">Raise by</span><input class="input" id="gsp-r" type="number" min="1" max="${Math.max(1,Math.min(room,have))}" step="1" inputmode="numeric" placeholder="Bars" value="${esc(String(S.gspR||''))}"></label><button type="button" class="btn ghost small-btn" data-act="gsp-raise"${have<1?' disabled':''}>Raise the offer</button>`:''}</div>`;}
  else tools=`<div class="row gsp-row"><label class="field"><span class="cz-flab">Gold bars</span><input class="input" id="gsp-g" type="number" min="${GSP_MIN}" max="${GSP_MAX}" step="1" inputmode="numeric" placeholder="${GSP_MIN} or more" value="${esc(String(S.gspG||''))}"></label>
    <label class="field"><span class="cz-flab">Event to add</span><select class="input" id="gsp-ev">${opt(S.gspEv&&free.includes(S.gspEv)?S.gspEv:free[0])}</select></label>
    <button type="button" class="btn small-btn" data-act="gsp-offer"${have<GSP_MIN?' disabled':''}>Offer to sponsor</button></div>${have<GSP_MIN?`<p class="hint">You hold ${alBars(have)}: an offer is ${alBars(GSP_MIN)} or more.</p>`:''}`;
  return `<section class="section gsp-next" aria-labelledby="gsp-next-h"><h2 class="h2" id="gsp-next-h">Sponsor ${esc(edName(nx))}</h2>
    <p class="muted">Offer gold bars to sponsor next week’s Games. The biggest offer when this week’s Games end wins: its flag and name head this page all week, and it adds one event the draw does not hold. The winner’s bars are spent; every other offer comes back in full. Until then you can raise your offer and change your event, but not lower or withdraw it.</p>
    ${list}${tools}</section>`;
}
document.addEventListener('input',x=>{const t=x.target;if(!t)return;if(t.id==='gsp-g')S.gspG=t.value;else if(t.id==='gsp-r')S.gspR=t.value;});
document.addEventListener('change',x=>{const t=x.target;if(!t||!S.nation||OBS)return;if(t.id==='gsp-ev')S.gspEv=t.value;else if(t.id==='gsp-pick')gspPick(t.value);});
document.addEventListener('click',x=>{
  const b=x.target&&x.target.closest&&x.target.closest('[data-act]');if(!b||!S.nation||OBS)return;const a=b.dataset.act;
  if(a==='gsp-offer'){const ev=(document.getElementById('gsp-ev')||{}).value||S.gspEv||'';gspOffer(+((document.getElementById('gsp-g')||{}).value||S.gspG||0),ev);return;}
  if(a==='gsp-raise'){gspRaise(+((document.getElementById('gsp-r')||{}).value||S.gspR||0));return;}
});
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.GSINK={alBanner,alSeatSVG,alVaultHTML,alGoldPledge,alGoldDonors,alGildAt,gamesSponsors,gamesSponsor,gspEventOf,gspEvent,gspOffer,gspRaise,gspPick,gspClaim,GSP_V,GSP_MIN,GSP_MAX};}catch(e){}

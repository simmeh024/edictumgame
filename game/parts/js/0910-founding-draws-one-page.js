/* ── founding draws one page ──
   Founding drew up to three pages in a row, each thrown away by the next: found() drew the Nation page, then the
   founding edict went to the Edicts page and opened the edict (or the land office went to the Map). On a phone that
   was well over a second before the page the player sees. While found() and what follows it run, draws are held
   (RENDER_HOLD, the outermost render) and the last page is drawn once at the end, with the edict's heading focused
   as edictOpen focuses it. A refusal (a name taken, a full region) is drawn the same way, once. The new nation's page
   is shown before its map is made (MAP_AFTER). */
render=(f=>function(){if(RENDER_HOLD.n){RENDER_HOLD.held=true;return;}if(mapBusy()){mapRenderLater();return;}return f.apply(this,arguments);})(render);
found=(f=>function(){
  const had=S.nation;RENDER_HOLD.n++;let r;
  try{r=f.apply(this,arguments);}finally{RENDER_HOLD.n--;}
  if(!RENDER_HOLD.n&&RENDER_HOLD.held){RENDER_HOLD.held=false;MAP_AFTER.on=!!S.nation&&S.nation!==had;try{render();}finally{MAP_AFTER.on=false;}
    if(S.nation&&S.nation!==had){window.scrollTo(0,0);
      if(S.view==='issues'&&S.openIssue){const h=document.querySelector('.edict .h1');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}}}}
  return r;
})(found);

/* ───────── the nation page, ideas of 2026-11-16: who collected your stamp, what a nation has and needs, its neighbours ─────────
   (the factbook's two halves are in factbook(), the leader on the card in heroLead(), and Open to beside n.vl) */

/* ── who collected your stamp this week ──
   A collected stamp stays in the collector's private half (pp.v); the shared half kept only a short hash of each nation
   whose stamp it carries (pph). It now also keeps the stamps it collected in the last 8 days, with the minute they were
   collected (n.ppr = [[hash, minute], …], newest first, at most 40), so a nation can name who collected its stamp this
   week. Anyone could already tell who carries whose stamp from pph; ppr only adds when. */
const PPR_KEEP=8*DAY,PPR_MAX=40;
/* kept in n.ppn since 4 Dec 2026: n.ppr is the census of people coming in (people of the place, ppRampAdd), which this
   hook overwrote on every save, so people taken in battle never reached the census. An older tab's list in ppr is read */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc)return;now=now||Date.now();const v=(n.pp&&n.pp.v)||{};
  const a=Object.keys(v).map(id=>[id,+(v[id]&&v[id][2])||0]).filter(([,t])=>t>0&&now-t<PPR_KEEP&&t<=now+6e4).sort((p,q)=>q[1]-p[1]).slice(0,PPR_MAX).map(([id,t])=>[ppHash(id),Math.floor(t/6e4)]);
  if(a.length)n.ppn=a;else delete n.ppn;
  if(Array.isArray(n.ppr)&&n.ppr.some(Array.isArray)){const L=n.ppr.filter(e=>e&&!Array.isArray(e));if(L.length)n.ppr=L;else delete n.ppr;}
});
NORM_HOOKS.push((n,d)=>{
  const src=Array.isArray(d&&d.ppn)?d.ppn:Array.isArray(d&&d.ppr)?d.ppr:[];
  const a=src.filter(e=>Array.isArray(e)&&typeof e[0]==='string'&&/^[0-9a-z]{1,5}$/.test(e[0])&&Number.isInteger(e[1])&&e[1]>0).slice(0,PPR_MAX).map(e=>[e[0],e[1]]);
  if(a.length)n.ppn=a;
});
/* the nations of this region that collected id's stamp in the last 7 days, newest first */
function ppWho(id,now){
  if(S.mode==='local'||!S.world||!id)return [];const h=ppHash(id),out=[];now=now||Date.now();
  for(const w of Object.keys(S.world)){if(w===id)continue;const r=S.world[w];if(!r||r.npc||!r.name||!Array.isArray(r.ppn))continue;
    const e=r.ppn.find(q=>q[0]===h);if(!e)continue;const t=e[1]*6e4;if(now-t>7*DAY||t>now+6e4)continue;out.push({id:w,t,name:r.name});}
  return out.sort((a,b)=>b.t-a.t);
}
function ppWhoHTML(now){
  const me=myId();if(!S.nation||OBS||S.mode!=='world')return '';
  const k=ppCarried(me),W=ppWho(me,now),all=Math.max(k,W.length);
  if(!all)return '<p class="hint pp-who">No nation carries your entry stamp yet. A player collects it by opening your nation page.</p>';
  const names=W.slice(0,3).map(x=>nationLink(x.id,x.name,false)),more=W.length-names.length;
  return `<p class="pp-who"><b>Your stamp</b> is carried by ${all===1?'one nation':fmt0(all)+' nations'}.${W.length?` This week ${list(names.concat(more?[`${more} other${more===1?'':'s'}`]:[]))} collected it.`:' Nobody new collected it this week.'}</p>`;
}

/* ── what a nation has to spare and what it is short of, as the Trade page reckons it (a surplus at 110% of what it
   needs, a shortage under 90%), under the visitor's buttons; each marked where it meets the visitor's own need.
   Left out while the nation keeps its trade or its economy classified. "Propose a trade" fills in the form from it:
   ask for what they have spare that you are shortest of, and send what they are short of that you have most spare. ── */
function hnOf(id){
  const E=economy(),i=E.T.byId[id];if(i===undefined)return null;const sp=r=>E.sup[r][i]-E.dem[r][i];
  return {E,i,has:RES.filter(r=>E.ratio[r][i]>=1.1&&sp(r)>=1).sort((a,b)=>sp(b)-sp(a)),need:RES.filter(r=>E.ratio[r][i]<0.9).sort((a,b)=>E.ratio[a][i]-E.ratio[b][i])};
}
function hnHidden(x,now){return !x||clsHide(x,'trd',now)||clsHide(x,'eco',now);}
function hnLine(x,now){
  if(!x||(x.me&&!x.prev)||hnHidden(x,now))return '';let H=null;try{H=hnOf(x.id);}catch(e){H=null;}
  if(!H||!H.has.length&&!H.need.length)return '';
  const E=H.E,mi=x.prev||OBS||!S.nation?undefined:E.T.byId[myId()];
  const tag=(r,short)=>mi===undefined?'':short?(E.ratio[r][mi]<0.9?'<span class="hn-you">you are short</span>':''):(E.sup[r][mi]-E.dem[r][mi]>=1?'<span class="hn-you">you have spare</span>':'');
  const item=(r,short)=>`<li>${resIco(r,'s')}<span>${esc(RES_INFO[r][0])}</span>${tag(r,short)}</li>`;
  const grp=(k,rs,short)=>rs.length?`<div class="hn-g"><span class="hn-k">${k}</span><ul>${rs.map(r=>item(r,short)).join('')}</ul></div>`:'';
  return `<section class="hn-line" aria-label="What ${esc(x.n.name)} has to spare and is short of"><span class="lbl">Board of Trade</span>${grp('To spare',H.has,true)}${grp('Short of',H.need,false)}</section>`;
}
/* fills in the Trade page's form for a deal with w; returns what to say above the form, or '' (the form as it was) */
function hnFill(w){
  const now=Date.now(),me=myId(),x=findNation(w);if(!S.nation||OBS||!x||x.me||w===me||hnHidden(x,now))return '';
  const E=economy(),i=E.T.byId[me],j=E.T.byId[w];if(i===undefined||j===undefined)return '';
  const sp=(r,k)=>E.sup[r][k]-E.dem[r][k],theirs=RES.filter(r=>sp(r,j)>=0.5);if(!theirs.length)return '';
  const rr=theirs.slice().sort((a,b)=>E.ratio[a][i]-E.ratio[b][i]||sp(b,j)-sp(a,j))[0],gap=-sp(rr,i);
  const ra=clamp(Math.floor(Math.min(sp(rr,j),gap>=0.5?Math.ceil(gap*2)/2:4,8)*2)/2,0.5,8);
  fillDeal(w,rr,ra,true);
  const send=RES.filter(r=>r!==rr&&E.ratio[r][j]<0.9&&sp(r,i)>=0.5).sort((a,b)=>sp(b,i)-sp(a,i))[0];
  if(send){let fx=1;try{fx=cuTradeQuote(me,w).factor||1;}catch(e){}const pg=E.price[send],pr=E.price[rr];
    S.trade.gr=send;S.trade.ga=String(Math.max(0.5,Math.min(Math.ceil(+S.trade.ra*pr/pg*fx*2)/2,Math.floor(sp(send,i)*2)/2)));}
  return `Filled in from what ${x.n.name} has to spare${send?' and is short of':''}. Change anything before you propose it.`;
}

/* ── the nations on a nation's borders: flag, name, the length of the border (its hexes that touch the neighbour), war,
   peace, alliance and treaties between the two, and the nation's record of goodwill with each; longest border first.
   On the player's own Nation page just after Territory, and a section of its own on the page visitors see. ── */
const NB_SHOW=12,NB_MEMO=new WeakMap();
/* how long each of nation i's borders is: its hexes that touch each neighbour (kept for each drawing of the map) */
function nbLens(T,i){
  let m=NB_MEMO.get(T);if(!m)NB_MEMO.set(T,m=new Map());if(m.has(i))return m.get(i);const len=new Map();
  for(let c=0;c<MAP.N;c++){if(T.owner[c]!==i)continue;const seen=new Set();
    for(let d=0;d<6;d++){const q=MAP.nbr[c*6+d];if(q<0)continue;const o=T.owner[q];if(o>=0&&o!==i&&!seen.has(o)){seen.add(o);len.set(o,(len.get(o)||0)+1);}}}
  m.set(i,len);return len;
}
function nbSection(x,now){
  if(!x||!x.n)return '';const T=territory(),i=T.byId[x.id];if(i===undefined)return '';
  const js=bordersOf(T,i);if(!js.length)return '';
  const len=nbLens(T,i);
  const own=!!x.me&&!x.prev,me=myId(),nm=esc(x.n.name);now=now||Date.now();
  const rows=js.map(j=>({j,y:T.list[j],l:len.get(j)||0})).filter(r=>r.y&&r.y.n).sort((a,b)=>b.l-a.l||T.count[b.j]-T.count[a.j]);
  const li=({y,l})=>{
    const id=y.id,you=!own&&!x.prev&&!OBS&&id===me,chips=[];let w={war:false};
    try{w=own?warWith(id):pairWar(x.id,id);}catch(e){}
    if(w.war)chips.push('<span class="chip war">At war</span>');
    else if(sameAlliance(own?me:x.id,id))chips.push('<span class="chip ok">Allies</span>');
    else if(w.truceUntil&&w.truceUntil>now)chips.push('<span class="chip">Truce</span>');
    else chips.push('<span class="chip">At peace</span>');
    try{for(const k of TY_RULES.kinds)if(tyOf(own?me:x.id,id,k))chips.push(`<span class="chip">${tyIco(k)}${esc(TY_K[k][0])}</span>`);}catch(e){}
    const g=gwOf(x.n,id);
    return `<li class="nb-row"><span class="mflag">${flagSVG(y.n.flag,'Flag of '+y.n.name)}</span><span class="nb-n"><span>${nationLink(id,y.n.name,!!y.me)}${you?' <span class="chip you">You</span>':''}</span><span class="hint">${l} ${l===1?'hex':'hexes'} on the border${y.npc?' · computer-run':''}</span></span><span class="nb-c">${chips.join('')}${g?`<span class="nb-gw" title="${own?'Your':esc(cap1(theName(x.n)))+'’s'} record with ${esc(y.n.name)}">${esc(gwWord(g))} (${g>0?'+':''}${g})</span>`:''}</span></li>`;
  };
  const more=rows.length-NB_SHOW,cnt=rows.length===1?'One nation borders':rows.length+' nations border';
  return `<section class="section nb-sec"><h2 class="h2">Neighbours</h2><p class="hint">${cnt} ${nm}, the longest border first${own?'':`, with how ${nm} stands with each`}.</p>
    <ul class="nb-list">${rows.slice(0,NB_SHOW).map(li).join('')}</ul>${more>0?`<p class="hint">And ${more} more, with shorter borders.</p>`:''}</section>`;
}

/* ───────── the nation page other players see: its layout, and its classified files ─────────
   A player arranges the page other nations see (Customise › Nation page). The card, the row of actions under it and
   the overview with the factbook stay at the top; every section below them moves, in the order kept in n.vl.o (keys
   of VL_SECS, each hook registered with vsAdd; a section added to the game later takes its default place after the
   one before it). n.vl.c lists the classified topics (CLS), as many as clsMax allows, the first chosen kept first:
   visitors see them blacked out, on the page and in its statistics, until their agents read them. A successful
   operation reads its own topics (CLS_OPS; Gather intelligence reads every one, a military mission the army), and
   they stay open to that visitor for CLS_READ, kept in its own file on the nation (n.ifl[id].r: topic → when read).
   The nation's own player previews the page as a visitor without clearance would see it; staff observing a region
   see everything. n.vl is in the shared half (visitors need it at once) and is left out while all is at its default.
   Like the rest of a record, this is the game's secrecy rather than the database's, and the region's rankings and
   the Census still list every nation. */
const VL_SECS=[
  {k:'fr',t:'Freedoms',d:'Civil rights, the economy and political freedom, on three scales'},
  {k:'rel',t:'Relations',d:'How the visitor and you stand: goodwill, trade, war',v:1},
  {k:'asm',t:'Regional Assembly',d:'Your seat and record, and endorsing you'},
  {k:'ter',t:'Territory',d:'Your land on the map'},
  {k:'nb',t:'Neighbours',d:'The nations on your borders, and how you stand with each'},
  {k:'cit',t:'Cities',d:'Your cities, their people and buildings',cls:'cit'},
  {k:'prv',t:'Provinces',d:'Your provinces and their governors',cls:'prv'},
  {k:'leg',t:'Recent legislation',d:'The last eight edicts you ruled on',cls:'leg'},
  {k:'cab',t:'Cabinet',d:'Who runs your nation',cls:'cab'},
  {k:'cu',t:'National currency',d:'Your banknote and its exchange rate',cls:'cu'},
  {k:'air',t:'National airline',d:'Your airline’s logo and aircraft, once you have an Airport'},
  {k:'fp',t:'National fingerprint',d:'Twenty census scores as petals'},
  {k:'ach',t:'Honours',d:'Your achievements'},
  {k:'mu',t:'Museum',d:'Your museum and its pinned artefacts'},
  {k:'pp',t:'Passport',d:'The entry stamp visitors collect'},
  {k:'sp',t:'Space',d:'Your space programme and the belt',cls:'sp'},
  {k:'fl',t:'Fading bonuses',d:'What your fleeting finds still give'},
  {k:'war',t:'Wars',d:'Wars fought, their reports, and war memorials'},
  {k:'dorm',t:'Long sleeps',d:'When your nation lay silent'},
  {k:'cv',t:'Intelligence file',d:'The visitor’s covert operations against you',v:1},
  {k:'gf',t:'Send a gift',d:'A gift from the visitor to you',v:1}
];
const VL_BY=Object.fromEntries(VL_SECS.map(s=>[s.k,s])),VL_DEF=VL_SECS.map(s=>s.k);
/* the topics a nation can classify: [key, name, what visitors lose, the operations that read it (w: a military mission)] */
const CLS=[
  ['mil','Armed forces','The army line of the factbook, and the Military tab of your statistics',['g','w']],
  ['eco','Economy','Income, output, tax and industry in the factbook and the overview, and the Economy and Budget tabs of your statistics',['g','m']],
  ['trd','Trade','The count of your trade deals in the factbook',['g','d']],
  ['cit','Cities','The Cities section',['g','b']],
  ['prv','Provinces','The Provinces section',['g']],
  ['leg','Legislation','Recent legislation, and the Timeline tab of your statistics',['g','s']],
  ['cab','Cabinet','The Cabinet section',['g','m']],
  ['cu','Currency','The National currency section',['g','c','r']],
  ['sp','Space programme','What you have in space and in the belt',['g']]
];
const CLS_BY=Object.fromEntries(CLS.map(c=>[c[0],{k:c[0],n:c[1],w:c[2],ops:c[3]}])),CLS_BASE=3,CLS_READ=7*DAY;
const CLS_OPS={};for(const c of CLS)for(const o of c[3])(CLS_OPS[o]=CLS_OPS[o]||[]).push(c[0]);
/* the factbook's lines each topic blacks out */
const CLS_FB={mil:['Army'],eco:['Average income','Economic output','Income tax','Largest industry','Growth'],trd:['Trade deals']};
const CLS_ST='<span class="cls-st">Classified</span>',CLS_ST_SM='<span class="cls-st sm">Classified</span>';
/* each black bar says what it is when pointed at (players took the bars for figures that failed to load, 3-4 Dec 2026) */
const CLS_TIP='Classified: its government keeps this secret. Your agents read it on a successful operation';
const CLS_BAR=`<span class="cls-bar" role="img" aria-label="Classified" title="${CLS_TIP}"></span>`,CLS_BAR_IN=`<span class="cls-bar in" role="img" aria-label="classified" title="${CLS_TIP}"></span>`;
const clsOpN=o=>o==='w'?'Military mission':(CV_KINDS[o]||{}).n||'Covert operation';
const orList=a=>a.length<2?a[0]||'':a.slice(0,-1).join(', ')+' or '+a[a.length-1];

/* the page's order: what its player chose, with any section they never placed at its default place */
function vlOrder(n){
  const v=n&&n.vl,a=v&&Array.isArray(v.o)?[...new Set(v.o.filter(k=>typeof k==='string'&&VL_BY[k]))]:[];if(!a.length)return VL_DEF.slice();
  VL_DEF.forEach((k,i)=>{if(a.includes(k))return;let j=-1;for(let p=i-1;p>=0&&j<0;p--)j=a.indexOf(VL_DEF[p]);a.splice(j+1,0,k);});
  return a;
}
/* how many topics a nation may classify: three, a fourth with the Counter-Intelligence Bureau, a fifth with a listening post at level 3 */
function clsMax(n){let m=CLS_BASE;try{if(pol(n).counterIntel)m++;if(buLv(n,'listen')>=3)m++;}catch(e){}return m;}
function clsRaw(n){const v=n&&n.vl;return v&&Array.isArray(v.c)?[...new Set(v.c.filter(k=>typeof k==='string'&&CLS_BY[k]))]:[];}
/* what is classified: the first clsMax chosen (a nation that loses its Counter-Intelligence Bureau keeps the first three) */
function clsOf(n){return !n||n.npc?[]:clsRaw(n).slice(0,clsMax(n));}
/* may the reader see topic k of nation x: on their own page, observing as staff (obsStaff: a player visiting sees what
   a stranger does), or when their file read it within CLS_READ.
   x.prev is the nation's own page in preview, seen as a visitor without clearance */
function clsSeen(x,k,now){
  if(!x||x.npc)return {ok:true};if(x.me&&!x.prev)return {ok:true,own:true};if(OBS)return obsStaff()?{ok:true,staff:true}:{ok:false};if(x.prev||!S.nation)return {ok:false};
  const r=ibFile(S.nation,x.id).r,t=r&&r[k];return typeof t==='number'&&now-t<CLS_READ&&t<=now+6e4?{ok:true,t,until:t+CLS_READ}:{ok:false};
}
function clsHide(x,k,now){return clsOf(x&&x.n).includes(k)&&!clsSeen(x,k,now||Date.now()).ok;}
/* an operation's success writes what it read into the file: the topics it goes with that the nation classifies then */
function clsRead(n,id,keys,now){if(!n||!id||!keys||!keys.length)return;const r=Object.assign({},ibFile(n,id).r||{});for(const k of keys)if(CLS_BY[k])r[k]=now;ibFileSet(n,id,{r},now);}
function clsBars(seed,k){const r=rng(hash(seed));let h='';for(let i=0;i<k;i++)h+=`<i style="width:${Math.round(46+r()*48)}%"></i>`;return `<span class="cls-bars" aria-hidden="true">${h}</span>`;}
function clsOpBtns(x,ops){
  if(!S.nation||OBS||!x||x.prev||x.me||x.npc)return '';
  return ops.filter(o=>o!=='c'||pgAvailable(S.nation,'finance')).map(o=>`<button type="button" class="btn ghost small-btn" data-act="cls-op" data-id="${esc(x.id)}" data-k="${o}">${esc(clsOpN(o))}</button>`).join('');
}
function clsWhy(x,c){
  if(x.prev)return `Visitors see this blacked out until their agents read it on a successful operation: ${esc(orList(c.ops.map(clsOpN)))}.`;
  return `${esc(x.n.name)} keeps its ${esc(c.n.toLowerCase())} classified. Your agents read ${c.k==='cit'||c.k==='prv'||c.k==='mil'?'them':'it'} on a successful operation: ${esc(orList(c.ops.map(clsOpN)))}, and ${c.k==='cit'||c.k==='prv'||c.k==='mil'?'they':'it'} then ${c.k==='cit'||c.k==='prv'||c.k==='mil'?'stay':'stays'} open to you for 7 days.`;
}
/* a classified section, as a visitor without clearance sees it */
function clsCard(x,s){
  const c=CLS_BY[s.cls],b=clsOpBtns(x,c.ops);
  return `<section class="section cls-card" aria-labelledby="cls-h-${s.k}"><div class="cls-hd"><h2 class="h2" id="cls-h-${s.k}">${esc(s.t)}</h2>${CLS_ST}</div>${clsBars(x.id+'|'+s.k,3)}
    <p class="hint">${clsWhy(x,c)}</p>${b?`<div class="row cls-acts">${b}</div>`:''}</section>`;
}
/* a statistics tab in the same state */
function clsPane(x,k){
  const c=CLS_BY[k],b=clsOpBtns(x,c.ops);
  return `<div class="cls-pane"><div class="cls-hd"><p class="lbl-h">${esc(c.n)}</p>${CLS_ST}</div>${clsBars(x.id+'|st|'+k,5)}<p>${clsWhy(x,c)}</p>${b?`<div class="row cls-acts">${b}</div>`:''}</div>`;
}
/* above a section a visitor's agents have opened */
function clsLift(c){
  return `<p class="cls-lift"><span class="cls-st open">Declassified</span><span>${c.staff?'Classified by its government. Staff see it.':`Read by your agents ${esc(rel(c.t))}. Open to you until ${esc(fmtDate(c.until))}.`}</span></p>`;
}
/* the factbook: classified lines blacked out, or marked where the reader may see them. Its own player sees the real
   lines, in the "As others see it" preview too (a player took their own preview's black bars for figures that failed to
   load, 3 Dec 2026), and their own page says where to change them */
function vlFactbook(x,h,now){
  const cs=clsOf(x.n).filter(k=>CLS_FB[k]);if(!cs.length)return h;let hid=0,own=0;
  for(const k of cs){const c=x.prev?{ok:true,own:true}:clsSeen(x,k,now);if(c.own)own++;
    for(const l of CLS_FB[k])h=h.replace(new RegExp('<div><dt>'+l+'</dt><dd>[\\s\\S]*?</dd></div>'),m=>{
      if(c.ok)return m.replace('</dt>',`<span class="cls-tag" title="${c.own?'Classified: visitors see it blacked out':c.staff?'Classified':'Declassified for you until '+esc(fmtDate(c.until))}">${c.own||c.staff?'classified':'declassified'}</span></dt>`);
      hid++;return `<div class="cls-row"><dt>${l}</dt><dd>${CLS_BAR}</dd></div>`;});}
  /* (no link from the preview, which is inert, nor from a region visited read-only) */
  if(own)return h.replace('<button class="btn ghost fb-more"',m=>`<p class="hint cls-fbn">${CLS_ST_SM} Visitors see the lines marked classified blacked out until their agents read them.${x.prev||OBS?'':' <button type="button" class="linkish small" data-act="vl-edit">Change what is classified</button>'}</p>${m}`);
  if(!hid)return h;
  const g=clsOpBtns(x,['g']);
  return h.replace('<button class="btn ghost fb-more"',m=>`<p class="hint cls-fbn">${CLS_ST_SM} ${esc(x.n.name)} keeps the black lines classified.${g?' Gathering intelligence reads them all.':''}</p>${m}`);
}
/* the overview: the economy's figures blacked out while it is classified, and a line under it saying who hid them and
   how they are read. Its own player's preview keeps the real figures, marked where visitors see the bars (a player took
   their own preview's bars for figures that failed to load, 3 Dec 2026) */
function vlOverview(x,ps,now){
  if(!clsHide(x,'eco',now))return ps;
  const m=v=>x.prev?`<span class="cls-pv">${v}<span class="cz-sr"> (blacked out for visitors)</span></span>`:CLS_BAR_IN;
  return ps.map(p=>p.replace(/(income tax rate is )(\d+%)/,(a,b,v)=>b+m(v)).replace(/(economy, worth )(.+?)( a year, is led by the )(.+?)( industry)/,(a,b,v,c,w,d)=>b+m(v)+c+m(w)+d)).concat(clsOvNote(x));
}
/* under the overview: what the bars are, who hid them, how they are read, and where a player classifies their own */
function clsOvNote(x){
  const set=S.nation&&!OBS&&!x.prev?' <button type="button" class="linkish small" data-act="vl-edit">Classify your own in Customise</button>':'';
  return `<span class="hint cls-ovn">${CLS_ST_SM} ${x.prev?'Visitors see the marked figures as black bars: you keep your economy classified (Customise › Nation page).':'The black bars are classified figures. '+clsWhy(x,CLS_BY.eco)}${set}</span>`;
}
/* each section's HTML by key, and what no key names (a hook added without one) */
function vlParts(x,now){
  /* in the preview a copy of the record, so the sections that offer their own player a way in (no land yet, no laws yet) draw as a visitor sees them */
  const n=x.n,nv=x.prev?Object.assign({},n):n,out={},extra=[],add=(k,h)=>{if(h)out[k]=(out[k]||'')+h;};
  const own={fr:()=>freedoms(n.s),rel:()=>relationCard(x),ter:()=>territorySection(x.id,nv),nb:()=>nbSection(x,now),cit:()=>citiesSection(x.id,n),leg:()=>legislation(nv),cab:()=>gvPublicCabinet(x)};
  for(const k of Object.keys(own)){if(x.prev&&VL_BY[k].v)continue;try{add(k,own[k]());}catch(e){}}
  for(const h of VISIT_SECTIONS){if(x.prev&&h.vk&&VL_BY[h.vk]&&VL_BY[h.vk].v)continue;let r='';try{r=h(x,now);}catch(e){r='';}if(Array.isArray(r))r=r.join('');if(!r)continue;if(h.vk&&VL_BY[h.vk])add(h.vk,r);else extra.push(r);}
  if(x.prev)for(const s of VL_SECS)if(s.v)out[s.k]=vlPh(s,n);
  return {out,extra};
}
/* in the preview, what each visitor sees for themselves */
function vlPh(s,n){
  const t={rel:`Each visitor sees here how they stand with ${n.name}: goodwill, trade deals, war and peace.`,cv:`Each visitor sees here their own covert operations against ${n.name}, and can plan one.`,gf:`Each visitor can send ${n.name} a postcard, a banknote or a taste of their national dish here.`}[s.k]||'';
  return `<section class="vs-ph"><p class="eyebrow">${esc(s.t)}</p><p class="hint">${esc(t)}</p></section>`;
}
function vlBody(x,now){
  const {out,extra}=vlParts(x,now),cls=new Set(clsOf(x.n)),secs=[],nav=[];
  for(const k of vlOrder(x.n)){
    const s=VL_BY[k];let h=out[k]||'';
    if(s.cls&&cls.has(s.cls)){const c=clsSeen(x,s.cls,now);if(!c.ok)h=clsCard(x,s);else if(h&&(c.t||c.staff))h=clsLift(c)+h;}
    if(!h)continue;secs.push(`<div class="vs" id="vs-${k}" data-vs="${k}">${h}</div>`);nav.push(k);
  }
  return {html:secs.join('')+extra.join(''),nav};
}
function vlNav(keys,x,now){
  if(keys.length<4)return '';
  return `<nav class="vs-nav" aria-label="On this page"><span class="lbl">On this page</span><span class="vs-nav-l">${keys.map(k=>{const s=VL_BY[k],h=!!s.cls&&clsHide(x,s.cls,now);
    return `<button type="button" class="vs-nav-b${h?' cls':''}" data-act="vs-jump" data-k="${k}">${esc(s.t)}${h?'<span class="cz-sr"> (classified)</span>':''}</button>`;}).join('')}</span></nav>`;
}
function vlPrevBar(n){
  return `<div class="vs-pbar" role="note"><div><p class="eyebrow">Preview</p><p><b>${esc(cap1(theName(n)))}</b> as other players see it: the classified sections blacked out, your classified figures marked where visitors see black bars, and what each visitor sees for themselves held as a placeholder. Nothing on it can be clicked here.</p></div>
    <div class="row"><button type="button" class="btn sm" data-act="vl-edit">Arrange it in Customise</button><button type="button" class="btn ghost sm" data-act="go" data-v="nation">Back to your nation</button></div></div>`;
}

/* ── Customise › Nation page ── */
const VL_GRIP='<svg viewBox="0 0 12 18" aria-hidden="true"><circle cx="3.5" cy="3.5" r="1.5"/><circle cx="8.5" cy="3.5" r="1.5"/><circle cx="3.5" cy="9" r="1.5"/><circle cx="8.5" cy="9" r="1.5"/><circle cx="3.5" cy="14.5" r="1.5"/><circle cx="8.5" cy="14.5" r="1.5"/></svg>';
const VL_UP='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 10l4-4 4 4"/></svg>',VL_DN='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
const VL_LOCK='<svg class="vl-lock" viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="7" width="9" height="7" rx="1"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>';
const VL_TICK='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
function vlCzSec(n){
  if(CZ.sec!=='n')return czShell('n','vl-sec','V','Nation page');
  const ord=vlOrder(n),on=new Set(clsOf(n)),raw=clsRaw(n),max=clsMax(n),L=ord.length,moved=ord.join()!==VL_DEF.join();
  const row=(k,i)=>{const s=VL_BY[k],c=!!s.cls&&on.has(s.cls);
    return `<li class="vl-row${c?' cls-on':''}" data-k="${k}" id="vl-row-${k}"><button type="button" class="vl-grip" id="vl-grip-${k}" data-k="${k}" aria-label="${esc(s.t)}, place ${i+1} of ${L}. Drag it, or press the up and down arrow keys, to move it">${VL_GRIP}</button>
      <span class="vl-n"><b>${esc(s.t)}</b><span class="vl-d">${esc(s.d)}</span>${c||s.v?`<span class="vl-tags">${c?CLS_ST_SM:''}${s.v?'<span class="chip vl-vis" title="Each visitor sees their own">Visitor’s own</span>':''}</span>`:''}</span>
      <span class="vl-mv"><button type="button" class="vl-mb" data-act="vl-mv" data-k="${k}" data-d="-1"${i?'':' disabled'} aria-label="Move ${esc(s.t)} up">${VL_UP}</button><button type="button" class="vl-mb" data-act="vl-mv" data-k="${k}" data-d="1"${i<L-1?'':' disabled'} aria-label="Move ${esc(s.t)} down">${VL_DN}</button></span></li>`;};
  const more=[pol(n).counterIntel?'':`the ${POLICIES.counterIntel[0]}`,buLv(n,'listen')>=3?'':`a ${BU.listen.n.toLowerCase()} at level 3`].filter(Boolean);
  const topic=([k,nm,w,ops])=>{const a=on.has(k),wait=!a&&raw.includes(k);
    return `<li><button type="button" class="cls-opt${a?' on':''}${wait?' wait':''}" id="cls-opt-${k}" data-act="cls-tog" data-k="${k}" aria-pressed="${a||wait}"><span class="cls-box" aria-hidden="true">${a||wait?VL_TICK:''}</span>
      <span class="cls-t"><b>${esc(nm)}</b><span class="vl-d">${esc(w)}.</span><span class="cls-by">Read by ${esc(orList(ops.map(clsOpN)))}</span></span>${a?CLS_ST_SM:wait?'<span class="chip">Over the limit</span>':''}</button></li>`;};
  return `<section class="cz-sec vl-sec" id="cz-sec-n"><h2 class="fs-l"><span class="fs-n">V</span>Nation page</h2>
    <p class="hint fs-hint">The page other players see when they open ${esc(theName(n))}. Its card, the overview and the factbook stay at the top. Arrange everything below them, and classify what foreign eyes should not see.</p>
    <div class="row vl-top"><button type="button" class="btn" data-act="vl-preview">Preview your page</button>${moved?'<button type="button" class="btn ghost" data-act="vl-reset">Back to the default order</button>':''}</div>
    ${opCzHTML(n)}
    <div class="vl-grid">
      <div class="vl-col"><h3 class="sub-h">Order of the sections</h3><p class="hint">Drag a section by its handle, or use the arrows. A section with nothing to show is left out of the page.</p>
        <ul class="vl-fixed" aria-label="Fixed at the top"><li>${VL_LOCK}<span class="vl-n"><b>The card</b><span class="vl-d">Flag, name and motto, and the visitor’s buttons</span></span></li><li>${VL_LOCK}<span class="vl-n"><b>Overview and factbook</b><span class="vl-d">Always just below the card</span></span></li></ul>
        <ol class="vl-list" id="vl-list" aria-label="Sections, in order">${ord.map(row).join('')}</ol></div>
      <div class="vl-col"><h3 class="sub-h">Classified</h3>
        <p class="hint">A classified topic is blacked out for visitors, on your page and in your statistics, until their agents read it. A successful operation reads the topics named with it, Gathering intelligence reads them all, and what one nation’s agents read stays open to it for 7 days. Rankings and the Census still list you.</p>
        <p class="cls-cnt"><b>${on.size}</b> of ${max} classified<span class="hint"> · ${more.length?`${esc(cap1(list(more)))} would each allow one more.`:'Your service allows the most there is.'}</span></p>
        <ul class="cls-list">${CLS.map(topic).join('')}</ul></div>
    </div></section>`;
}
/* saving: the order and the classified topics, both left out while at their default; Undo puts the last back */
function vlSave(fn,lb){
  const n=S.nation;if(!n||OBS)return false;const was=n.vl?clone(n.vl):null,v={o:vlOrder(n),c:clsRaw(n),p:opOf(n)};fn(v);
  const o={},ord=v.o.filter(k=>VL_BY[k]),c=[...new Set(v.c)].filter(k=>CLS_BY[k]),p=OPEN_TO.map(x=>x[0]).filter(k=>v.p.includes(k));if(ord.join()!==VL_DEF.join())o.o=ord;if(c.length)o.c=c;if(p.length)o.p=p;
  const nv=Object.keys(o).length?o:null;if(JSON.stringify(nv)===JSON.stringify(was))return false;
  czUndoPush({vl:was},lb);const m=clone(n);if(nv)m.vl=nv;else delete m.vl;commit(m);render();return true;
}
function vlSay(t){let el=document.getElementById('vl-live');if(!el){el=document.createElement('p');el.id='vl-live';el.className='cz-sr';el.setAttribute('aria-live','polite');document.body.appendChild(el);}el.textContent='';setTimeout(()=>{el.textContent=t;},30);}
function vlFocus(sel,alt){const b=document.querySelector(sel);if(b&&!b.disabled){b.focus({preventScroll:true});return;}const c=alt&&document.querySelector(alt);if(c)c.focus({preventScroll:true});}
function vlMove(k,d,from){
  const o=vlOrder(S.nation),i=o.indexOf(k),j=i+d;if(i<0||j<0||j>=o.length)return;o.splice(i,1);o.splice(j,0,k);
  if(!vlSave(v=>{v.o=o;},'the page layout'))return;vlSay(`${VL_BY[k].t}: place ${j+1} of ${o.length}.`);
  if(from==='grip')vlFocus('#vl-grip-'+k);else vlFocus(`#vl-row-${k} [data-d="${d}"]`,'#vl-grip-'+k);
}
function clsToggle(k){
  const n=S.nation;if(!n||!CLS_BY[k])return;const raw=clsRaw(n),on=raw.includes(k),max=clsMax(n);
  if(!on&&clsOf(n).length>=max){toast(`You can classify ${max} topics. Declassify one first.`);return;}
  if(!vlSave(v=>{v.c=on?raw.filter(q=>q!==k):clsOf(n).concat(k);},'the classified topics'))return;
  vlSay(`${CLS_BY[k].n}: ${on?'no longer classified':'classified'}.`);vlFocus('#cls-opt-'+k);
}
function vlPreview(){if(!S.nation)return;S.visit=myId();go('visit');window.scrollTo(0,0);}

/* dragging a section by its handle: the row follows the pointer through the list, and the order is saved on release.
   Redraws wait while a row is held */
const VLD={on:null,held:false};
const vlDomOrder=ol=>[...ol.querySelectorAll('.vl-row')].map(li=>li.dataset.k);
document.addEventListener('pointerdown',e=>{
  const g=e.target.closest&&e.target.closest('.vl-grip');if(!g||e.button>0||!S.nation)return;const li=g.closest('.vl-row'),ol=li&&li.parentElement;if(!ol)return;
  e.preventDefault();try{g.setPointerCapture(e.pointerId);}catch(_){}
  VLD.on={g,li,ol,id:e.pointerId,y:e.clientY,start:vlDomOrder(ol).join()};li.classList.add('vl-drag');ol.classList.add('vl-dragging');
});
document.addEventListener('pointermove',e=>{
  const d=VLD.on;if(!d||e.pointerId!==d.id)return;e.preventDefault();const y=e.clientY,rows=[...d.ol.querySelectorAll('.vl-row')],i=rows.indexOf(d.li);
  const p=rows[i-1],q=rows[i+1];
  if(p){const r=p.getBoundingClientRect();if(y<r.top+r.height/2)d.ol.insertBefore(d.li,p);}
  if(q){const r=q.getBoundingClientRect();if(y>r.top+r.height/2)d.ol.insertBefore(d.li,q.nextSibling);}
  if(y<64)window.scrollBy(0,-12);else if(y>window.innerHeight-64)window.scrollBy(0,12);
},{passive:false});
function vlDrop(e){
  const d=VLD.on;if(!d||(e&&e.pointerId!==d.id))return;VLD.on=null;d.li.classList.remove('vl-drag');d.ol.classList.remove('vl-dragging');
  const o=vlDomOrder(d.ol),k=d.li.dataset.k,changed=o.join()!==d.start,keep=changed&&(e&&e.type)!=='pointercancel',held=VLD.held;VLD.held=false;
  if(keep&&vlSave(v=>{v.o=o;},'the page layout')){vlSay(`${VL_BY[k].t}: place ${o.indexOf(k)+1} of ${o.length}.`);vlFocus('#vl-grip-'+k);return;}
  if(held||changed)render();
}
document.addEventListener('pointerup',vlDrop);document.addEventListener('pointercancel',vlDrop);
render=(f=>function(){if(VLD.on){VLD.held=true;return;}return f.apply(this,arguments);})(render);
document.addEventListener('keydown',e=>{
  const g=e.target.closest&&e.target.closest('.vl-grip');if(!g)return;const d=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;if(!d||e.altKey||e.ctrlKey||e.metaKey)return;
  e.preventDefault();vlMove(g.dataset.k,d,'grip');
});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='vl-mv'){vlMove(el.dataset.k,+el.dataset.d,'btn');return;}
  if(a==='vl-reset'){if(vlSave(v=>{v.o=VL_DEF.slice();},'the page layout'))toast('Your nation page is back in the default order. Undo puts it back.');return;}
  if(a==='cls-tog'){clsToggle(el.dataset.k);return;}
  if(a==='vl-preview'){vlPreview();return;}
  if(a==='vl-edit'){tutGo('customise','','cz-sec-n');return;}
  if(a==='vs-jump'){const t=document.getElementById('vs-'+el.dataset.k);if(t)uxJump(t);return;}
  if(a==='cls-op'){const id=el.dataset.id,k=el.dataset.k;S.cvTg=id;S.cvK=k;S.cvMsg='';S.cvShow=null;S.ibTab='ops';if(k==='w'){S.spyTarget=id;S.spyShow=null;}go('intel');return;}
});

/* the section joins Presentation, after Stationery */
CZ_SECS.push(['n','Nation page','nation page layout sections order arrange move visitors classified classify redact secret secrecy spies']);CZ_TABS.find(t=>t[0]==='look')[2].push('n');
CZ_SLUG.n='nationpage';CZ_SEC_SUB.n='Layout and classified files';
{const base=VIEWS_EXT.customise;VIEWS_EXT.customise=now=>{const h=base(now);if(!S.nation||typeof h!=='string'||h.includes('id="cz-sec-n"')||!h.includes('id="cz-dock"'))return h;
  const sec=vlCzSec(S.nation),j=h.indexOf('<section class="cz-sec" id="cz-sec-c"');return j>=0?h.slice(0,j)+sec+h.slice(j):h+sec;};}
UX_SETTINGS.push({v:'focus:cz-sec-n',l:'Nation page: layout and classified',g:'Design',words:'nation page layout sections order arrange move visitors classified classify redact secret secrecy spies hide black bars',view:'customise',target:'#cz-sec-n'});

/* ── Customise › Community Board: the signature under the player's posts (civic op cbSig, functions/board.js), with the
   author column as readers see it ── */
const CBS={v:null,busy:false};
function cbSigSec(n){
  if(S.uid)cbUserWant([S.uid]);
  const U=cbUser(S.uid),cur=U&&U.sg?String(U.sg):'',v=CBS.v==null?cur:CBS.v,hint=S.mode!=='world'?'Reconnect to write a signature.':accountActionHint('topic');
  const shown=v.trim()||'',me={a:S.uid,nm:n.name,fl:JSON.stringify(n.flag||{}),rg:n.reg||'',...(SHOP.doc&&SHOP.doc.owns&&SHOP.doc.owns.founder?{fd:true}:{})};
  return `<section class="cz-sec cbs-sec" id="cz-sec-w"><h2 class="fs-l"><span class="fs-n">VI</span>Community Board</h2>
    <p class="hint fs-hint">A line of your own under every post you write on the Community Board: a motto, a greeting, your alliance’s call to arms. Plain words, up to ${CB_SIG} characters. Staff may remove a signature that breaks the rules.</p>
    ${hint?`<div class="info">${hint}</div>`:`<form class="cbs-form" id="cbs-form"><label class="lbl" for="cbs-x">Your signature</label><input class="input" id="cbs-x" maxlength="${CB_SIG}" value="${esc(v)}" placeholder="Long live ${esc(n.name||'the republic')}!" autocomplete="off">
      <div class="cbs-row"><span class="hint" id="cbs-c">${v.length} / ${CB_SIG}</span><span class="row">${cur?`<button type="button" class="btn ghost" data-act="cbs-clear"${CBS.busy?' disabled':''}>Remove it</button>`:''}<button class="btn" type="submit"${CBS.busy||v.trim()===cur?' disabled':''}>${CBS.busy?'Saving…':'Save signature'}</button></span></div></form>`}
    <h3 class="sub-h">How your posts look</h3>
    <article class="cb-post cbs-post">${cbAuthor(me)}<div class="cb-body"><p class="cb-when">Just now</p><div class="post-x cb-x">Greetings from ${esc(n.name)}.</div><p class="cb-sig${shown?'':' cbs-none'}" id="cbs-pv">${esc(shown||'No signature yet.')}</p></div></article></section>`;
}
async function cbSigSave(sg){
  if(CBS.busy)return;CBS.busy=true;render();
  try{const r=await cbCall({op:'cbSig',sg}),d=Object.assign({},cbUser(S.uid)||{});if(r&&r.sg){d.sg=r.sg;achPend('cbs');}else delete d.sg;CB.users.set(S.uid,{d,at:Date.now()});CBS.v=null;
    toast(r&&r.sg?'Your signature is saved. It shows under your posts on the Community Board.':'Your signature is removed.');}
  catch(e){cbErr(e,'signature');}
  CBS.busy=false;render();
}
CZ_SECS.push(['w','Community Board','community board forum signature posts motto line']);CZ_TABS.find(t=>t[0]==='look')[2].push('w');
CZ_SLUG.w='board';CZ_SEC_SUB.w='Your signature under posts';
{const base=VIEWS_EXT.customise;VIEWS_EXT.customise=now=>{const h=base(now);if(!S.nation||typeof h!=='string'||h.includes('id="cz-sec-w"')||!h.includes('id="cz-dock"'))return h;
  const sec=cbSigSec(S.nation),j=h.indexOf('<section class="cz-sec" id="cz-sec-c"');return j>=0?h.slice(0,j)+sec+h.slice(j):h+sec;};}
UX_SETTINGS.push({v:'focus:cz-sec-w',l:'Community Board: your signature',g:'Design',words:'community board forum signature posts motto line',view:'customise',target:'#cz-sec-w'});

/* ── Customise › Passport: the cover, the pages and the entry stamp, with the same designer as the Passport page's
   Design tab (ppDesignHTML, whose tiles save through ppSet wherever they are drawn, and whose tab is PP.dtab). The
   Passport page keeps it too, beside turning the pages and arranging the stamps. */
function ppCzSec(n){
  if(CZ.sec!=='p')return czShell('p','pp-czsec','VII','Passport');
  return `<section class="cz-sec pp-czsec" id="cz-sec-p"><h2 class="fs-l"><span class="fs-n">VII</span>Passport</h2>
    <p class="hint fs-hint">The cover and pages of ${esc(theName(n))}’s passport, and the entry stamp other nations collect when they open your page. Richer colours, materials, shapes and inks come with the Passport &amp; travel achievements.</p>
    <div class="row pp-cz-top"><button type="button" class="btn ghost small" data-act="go" data-v="passport">Open your passport</button></div>
    ${ppDesignHTML(n)}</section>`;
}
CZ_SECS.push(['p','Passport','passport cover pages entry stamp colour material foil ornament emblem tint pattern watermark shape border ink device lettering wording visa']);CZ_TABS.find(t=>t[0]==='look')[2].push('p');
CZ_SLUG.p='passport';CZ_SEC_SUB.p='Cover, pages and entry stamp';
{const base=VIEWS_EXT.customise;VIEWS_EXT.customise=now=>{const h=base(now);if(!S.nation||typeof h!=='string'||h.includes('id="cz-sec-p"')||!h.includes('id="cz-dock"'))return h;
  const sec=ppCzSec(S.nation),j=h.indexOf('<section class="cz-sec" id="cz-sec-c"');return j>=0?h.slice(0,j)+sec+h.slice(j):h+sec;};}
document.addEventListener('input',e=>{
  const t=e.target;if(!t||t.id!=='cbs-x')return;CBS.v=t.value.slice(0,CB_SIG);
  const c=document.getElementById('cbs-c');if(c)c.textContent=CBS.v.length+' / '+CB_SIG;
  const cur=(cbUser(S.uid)||{}).sg||'',b=document.querySelector('#cbs-form button[type="submit"]');if(b)b.disabled=CBS.busy||CBS.v.trim()===cur;
  const pv=document.getElementById('cbs-pv');if(pv){const s=CBS.v.trim();pv.textContent=s||'No signature yet.';pv.classList.toggle('cbs-none',!s);}
});
document.addEventListener('submit',e=>{if(e.target&&e.target.id==='cbs-form'){e.preventDefault();cbSigSave(String(CBS.v==null?(cbUser(S.uid)||{}).sg||'':CBS.v).trim());}});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-act="cbs-clear"]'))cbSigSave('');});

/* ── Open to (nation page ideas, 2026-11-16) ──
   A player says what they would welcome from other players: labels under the card of their nation page, and a filter
   on the region's list of nations. Kept with the page's layout, in n.vl.p (in the shared half, left out when empty), so
   Customise's Undo takes them back like a moved section. "Slow replies" is not an invitation but a warning, and is
   drawn apart. */
const OPEN_TO=[
  ['trd','Trade','Trade deals and offers'],
  ['al','Alliances','An invitation to join or found an alliance'],
  ['dm','Letters','Letters about anything at all'],
  ['pen','Pen pals','Long letters, stories and role-play, not only business'],
  ['war','Rivalry','Wars, spies and border fights are welcome'],
  ['slow','Slow replies','Plays now and then: answers can take a few days']
];
const OPEN_BY=Object.fromEntries(OPEN_TO.map(x=>[x[0],x]));
function opOf(n){const v=n&&!n.npc&&n.vl;return v&&Array.isArray(v.p)?OPEN_TO.map(x=>x[0]).filter(k=>v.p.includes(k)):[];}
/* the labels on the card, once there are any; Customise (opCzHTML) is where they are set */
function heroOpen(n,id){
  const p=opOf(n),own=n===S.nation&&S.view==='nation'&&!OBS;
  if(!p.length)return '';
  const inv=p.filter(k=>k!=='slow');
  return `<p class="hero-op">${inv.length?`<span class="lbl">Open to</span>${inv.map(k=>`<span class="chip op-chip op-${k}" title="${esc(OPEN_BY[k][2])}">${esc(OPEN_BY[k][1])}</span>`).join('')}`:''}${p.includes('slow')?`<span class="chip op-chip op-slow" title="${esc(OPEN_BY.slow[2])}">Slow replies</span>`:''}${own?`<button type="button" class="linkish small op-ed" data-act="op-edit">Change</button>`:''}</p>`;
}
function opCzHTML(n){
  const p=new Set(opOf(n));
  return `<div class="op-set" id="op-set"><h3 class="sub-h">Open to</h3><p class="hint">Labels under your card, so visitors know what you would welcome. The region’s list of nations can be narrowed to those open to trade, alliances or letters.</p>
    <ul class="op-list" aria-label="Open to">${OPEN_TO.map(([k,l,d])=>`<li><button type="button" class="op-tog${p.has(k)?' on':''}" id="op-tog-${k}" data-act="op-tog" data-k="${k}" aria-pressed="${p.has(k)}"><span class="cls-box" aria-hidden="true">${p.has(k)?VL_TICK:''}</span><span><b>${esc(l)}</b><span class="vl-d">${esc(d)}</span></span></button></li>`).join('')}</ul></div>`;
}
function opToggle(k){
  const n=S.nation;if(!n||!OPEN_BY[k])return;const on=opOf(n).includes(k);
  if(!vlSave(v=>{v.p=on?v.p.filter(q=>q!==k):v.p.concat(k);},'what you are open to'))return;
  vlSay(`${OPEN_BY[k][1]}: ${on?'off':'on'}.`);vlFocus('#op-tog-'+k);
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act="op-tog"],[data-act="op-edit"]');if(!el||!S.nation||OBS)return;
  if(el.dataset.act==='op-tog')opToggle(el.dataset.k);else{try{czTabFor('cz-sec-n');}catch(e2){}tutGo('customise','','op-set');}
});
hero=(f=>function(n,opt){const h=f.apply(this,arguments);let o='';try{o=heroOpen(n,(opt&&opt.id)||'');}catch(e){o='';}
  return o?h.replace(/(<p class="hero-blurb">)/,o+'$1'):h;})(hero);

/* the record: n.vl = {o: section keys in order, c: classified topics, p: what the player is open to}, each checked against its list */
NORM_HOOKS.push((n,d)=>{
  delete n.vl;const v=d&&d.vl;if(!v||typeof v!=='object'||Array.isArray(v))return;const o={};
  if(Array.isArray(v.o)){const a=[...new Set(v.o.filter(k=>typeof k==='string'&&VL_BY[k]))];if(a.length)o.o=a;}
  if(Array.isArray(v.c)){const a=[...new Set(v.c.filter(k=>typeof k==='string'&&CLS_BY[k]))];if(a.length)o.c=a;}
  if(Array.isArray(v.p)){const a=[...new Set(v.p.filter(k=>typeof k==='string'&&OPEN_BY[k]))];if(a.length)o.p=a;}
  if(Object.keys(o).length)n.vl=o;
});

/* the Bureau: the planner says what an operation would read, and a file lists what was read */
function clsPlanLine(x,k,now){
  if(!x||x.npc||x.me)return '';const C=clsOf(x.n);if(!C.length)return '';const T=new Set(CLS_OPS[k]||[]),hit=C.filter(q=>T.has(q)),nm=q=>CLS_BY[q].n.toLowerCase();
  if(hit.length){const op=hit.filter(q=>clsSeen(x,q,now).ok);return `<p class="cls-plan">${CLS_ST_SM}<span>If it succeeds, your agents also read their classified ${esc(list(hit.map(nm)))}, open to you for 7 days${op.length?` (${esc(list(op.map(nm)))} already ${op.length===1&&op[0]!=='mil'?'is':'are'} open)`:''}.</span></p>`;}
  return `<p class="cls-plan">${CLS_ST_SM}<span>${esc(x.n.name)} keeps its ${esc(list(C.map(nm)))} classified. This operation does not read ${C.length===1&&C[0]!=='mil'?'it':'them'}; Gather intelligence reads every classified topic.</span></p>`;
}
ibOpsTab=(f=>function(n,now){let h=f.apply(this,arguments);try{const m=/class="cv-k" data-act="cv-k" data-k="(\w)" aria-pressed="true"/.exec(h),x=S.cvTg&&S.cvTg!=='@asm'?findNation(S.cvTg):null,line=m&&x?clsPlanLine(x,m[1],now||Date.now()):'';
  if(line)h=h.replace(/<p class="cv-fx">[\s\S]*?<\/p>/,'$&'+line);}catch(e){}return h;})(ibOpsTab);
ibFileDetail=(f=>function(n,id,now){let h=f.apply(this,arguments);try{
  now=now||Date.now();const r=ibFile(n,id).r||{},x=findNation(id),C=x?clsOf(x.n):[],ks=Object.keys(r).filter(k=>CLS_BY[k]).sort((a,b)=>r[b]-r[a]),left=C.filter(k=>!(now-(r[k]||0)<CLS_READ));
  if(!ks.length&&!C.length)return h;
  const li=ks.map(k=>{const open=now-r[k]<CLS_READ;return `<li><b>${esc(CLS_BY[k].n)}</b> <span class="hint">read ${esc(rel(r[k]))}, ${open?`open until ${esc(fmtDate(r[k]+CLS_READ))}`:'closed again'}${C.includes(k)?'':', no longer classified'}</span></li>`;}).join('');
  const sec=`<div class="ib-fs"><h3 class="lbl-h">Classified files</h3>${li?`<ul class="ib-bl">${li}</ul>`:''}${left.length?`<p class="hint">${li?'Still closed to you':'Classified, and closed to you'}: ${esc(list(left.map(k=>CLS_BY[k].n.toLowerCase())))}. Gather intelligence reads every classified topic.</p>`:''}</div>`;
  h=h.replace('<div class="ib-fs"><h3 class="lbl-h">Between you',sec+'$&');}catch(e){}return h;})(ibFileDetail);

HELP_EXT.push({k:'nationpage',t:'Your nation page, as others see it',body:n=>`<p>Other players open your nation from the Region page, the map and the board. You choose how that page is laid out in Customise, under Nation page: the card, the overview and the factbook always come first, and every section below them goes in the order you set. Drag a section by its handle or move it with the arrows. <b>Preview your page</b> shows it as a visitor sees it.</p>
  <p><b>Open to.</b> Above the order of the sections you can say what you would welcome from other players: trade, alliances, letters, pen pals or rivalry, and whether your replies may be slow. They show as labels on your card, and the Region page can narrow its list of nations to those open to trade, alliances or letters.</p>
  <p><b>What visitors see besides.</b> Under their buttons, your Board of Trade: what you have to spare and what you are short of (left out while you classify your trade or your economy), and Propose a trade fills in a deal from it. A Neighbours section lists the nations on your borders, the longest border first. Your Passport section says how many nations carry your entry stamp and who collected it this week.</p>
  <p><b>Classified.</b> You may classify up to ${CLS_BASE} topics: your armed forces, economy, trade, cities, provinces, legislation, cabinet, currency or space programme. The Counter-Intelligence Bureau and a listening post at level 3 each allow one more. A visitor sees a classified topic blacked out, on your page and in your statistics, until their agents read it. A successful covert operation reads the topics that go with it (stealing blueprints reads your cities, bribing a minister your cabinet and economy, a military mission your army), and gathering intelligence reads them all. What a nation’s agents read stays open to it for ${CLS_READ/DAY} days, and is listed in its file on you. Region rankings and the Census still list every nation.</p>`});

/* ───────── reputation (28 November 2026) ─────────
   One public label for each player's nation, judged from what every player and the server can see: the region's
   treaties (TY.docs, read by everyone) and the shared half of its record (log, gifts and gift replies, treasury
   pledges, calls to arms answered, embassies). It shows on the Diplomacy Overview (your own), on Relations and on
   other nations' pages, and computer nations weigh it when asked to sign a treaty: the server decides
   (functions/treaties.js with functions/reputation-rules.js, which holds the same rules as here; test/
   reputation.test.mjs checks that the two agree), and the Treaties tab's forecast uses the same numbers. */
/* ── rep: the rules ── */
const REP_WIN=30*DAY,REP_GIFT_WIN=14*DAY,REP_KEEP_AGE=14*DAY,REP_NEW=7*DAY;
const REP_KEYS=['oath','sanc','aggr','war','bluff','peace','ally','keeper','generous','connected','new','iso','steady'];
const REP_NAME={oath:'Oathbreaker',sanc:'Sanctions Breaker',aggr:'Aggressor',war:'Warmonger',bluff:'Sabre-Rattler',peace:'Peacemaker',ally:'Steadfast Ally',keeper:'Treaty Keeper',
  generous:'Generous',connected:'Well Connected',new:'Untested',iso:'Isolationist',steady:'Steady'};
const REP_NEED={oath:0,sanc:10,aggr:10,war:10,bluff:10,peace:-5,ally:-5,keeper:-5,generous:-5,connected:-5,new:0,iso:0,steady:0};
function repFacts(rec,treaties,id,now,bl,ag){
  rec=rec&&typeof rec==='object'?rec:{};const num=v=>Number(v)||0,arr=v=>Array.isArray(v)?v:[];
  const fd=num(rec.founded),inWin=(t,w)=>{t=num(t);return t>0&&t<=now&&now-t<w;};
  const T=arr(treaties).filter(t=>t&&Array.isArray(t.p)&&t.p.includes(id)&&!(t.f&&t.f[id]&&fd&&num(t.f[id])!==fd));
  const live=T.filter(t=>t.st==='active'||(t.st==='ending'&&now<num(t.end)));
  const broke=T.filter(t=>t.st==='broken'&&t.by===id&&inWin(t.bt,REP_WIN)).length;
  const kept=live.filter(t=>now-num(t.at||t.t)>=REP_KEEP_AGE).length;
  const log=arr(rec.log).filter(l=>l&&typeof l==='object');
  const wars=log.filter(l=>l.k==='war'&&inWin(l.t,REP_WIN)).length;
  const peace=log.filter(l=>l.k==='peace'&&inWin(l.t,REP_WIN)).length;
  const gifts=arr(rec.gft).filter(g=>g&&inWin(g.t,REP_GIFT_WIN)).length+arr(rec.gfr).filter(g=>g&&inWin(g.t,REP_GIFT_WIN)).length;
  const given=arr(rec.gft).filter(g=>g&&inWin(g.t,REP_WIN)).length+arr(rec.gfr).filter(g=>g&&inWin(g.t,REP_WIN)).length;
  const pledges=arr(rec.alp).filter(p=>p&&!p.ti&&inWin(p.t,REP_WIN)).length;
  const calls=arr(rec.cta).filter(c=>c&&inWin(c.t,REP_WIN)).length;
  const ems=rec.ems&&typeof rec.ems==='object'&&!Array.isArray(rec.ems)?rec.ems:{};
  const missions=Object.values(ems).filter(m=>m&&typeof m==='object'&&num(m.l)>=1).length;
  const sbreak=arr(rec.sxb).filter(b=>b&&typeof b==='object'&&inWin(b.t,REP_WIN)).length;
  return {broke,kept,live:live.length,wars,peace,gifts,given,pledges,calls,missions,sbreak,bluff:num(bl)>now?1:0,aggr:num(ag)>now?1:0,age:fd?Math.max(0,now-fd):0};
}
function repKey(f){
  if(f.broke)return 'oath';
  if(f.sbreak)return 'sanc';
  if(f.aggr)return 'aggr';
  if(f.wars>=3||(f.wars>=2&&!f.peace))return 'war';
  if(f.bluff)return 'bluff';
  if(f.peace>=2&&!f.wars)return 'peace';
  if(f.calls>=2)return 'ally';
  if(f.kept>=2)return 'keeper';
  if(f.gifts+f.pledges>=6)return 'generous';
  if(f.missions>=2)return 'connected';
  if(f.age<REP_NEW)return 'new';
  if(!f.live&&!f.given&&!f.pledges&&!f.missions&&!f.wars&&!f.calls&&!f.peace)return 'iso';
  return 'steady';
}
/* ── rep: the page ── */
const REP_TONE={oath:'down',sanc:'down',aggr:'down',war:'down',bluff:'down',peace:'up',ally:'up',keeper:'up',generous:'up',connected:'up',new:'',iso:'cool',steady:''};
/* a player's nation's reputation now ({k, f}); computer nations have none */
function repNation(id,now){
  const x=findNation(id);if(!x||x.npc||!x.n)return null;now=now||Date.now();
  const trs=[];try{for(const T of TY.docs.values())if(Array.isArray(T.p)&&T.p.includes(id))trs.push(T);}catch(e){}
  const f=repFacts(x.n,trs,id,now,typeof casBluff==='function'?casBluff(id):0,typeof cundBlame==='function'?cundBlame(id):0);return {k:repKey(f),f};
}
const repPl=(v,one,many)=>`${v} ${v===1?one:many}`;
function repWhy(k,f){
  return ({oath:`Broke ${f.broke===1?'a treaty':f.broke+' treaties'} in the last 30 days.`,
    sanc:`Went on trading with a nation the Assembly had put under sanctions, in the last 30 days.`,
    war:`Declared war ${repPl(f.wars,'time','times')} in the last 30 days${f.peace?`, and made peace ${repPl(f.peace,'time','times')}`:''}.`,
    aggr:'Began a war without a casus belli.',
    bluff:'Sent a casus belli that ended without a battle.',
    peace:`Made peace ${repPl(f.peace,'time','times')} in the last 30 days, and declared no war.`,
    ally:`Answered ${repPl(f.calls,'call','calls')} to arms in the last 30 days.`,
    keeper:`Has kept ${repPl(f.kept,'treaty','treaties')} in force for two weeks or more, and broken none.`,
    generous:`Sent ${repPl(f.gifts,'gift','gifts')} in the last two weeks${f.pledges?`, and gave to an alliance treasury ${repPl(f.pledges,'time','times')} this month`:''}.`,
    connected:`Keeps ${repPl(f.missions,'mission','missions')} abroad.`,
    new:'Founded less than a week ago: the region has yet to judge it.',
    iso:'No treaty, gift, mission or war in the last month: it keeps to itself.',
    steady:'Nothing remarkable, for good or ill, in the last month.'})[k]||'';
}
function repEffect(k){
  if(k==='oath')return `Computer nations sign no treaty with it until the broken treaty is ${TY_RULES.record/DAY} days old.`;
  const v=REP_NEED[k]||0;return v<0?`Computer nations ask ${-v} less affinity before they sign a treaty with it.`:v>0?`Computer nations ask ${v} more affinity before they sign a treaty with it.`:'';
}
function repChip(id,now){
  const r=repNation(id,now);if(!r)return '';const t=REP_TONE[r.k];
  return `<span class="chip rep-chip${t==='up'?' ok':t==='down'?' war':''}" title="${esc(repWhy(r.k,r.f))}">${esc(REP_NAME[r.k])}</span>`;
}
/* the ways to a good name, for the Overview card */
const REP_HOW=[['keeper','keep two treaties in force for two weeks'],['generous','send six gifts in two weeks'],['ally','answer two calls to arms'],
  ['peace','make peace twice without declaring war'],['connected','keep two missions abroad']];
function repCardHTML(now){
  const r=repNation(myId(),now);if(!r)return '';const t=REP_TONE[r.k],eff=repEffect(r.k);
  return `<div class="dp-card rep-card"><p class="eyebrow">Your reputation</p><p class="dp-big${t==='down'?' down':''}">${esc(REP_NAME[r.k])}</p><p class="hint">${esc(repWhy(r.k,r.f))}${eff?' '+esc(eff):''}</p>
    <details class="rep-how"><summary>How it changes</summary><p class="hint">Every nation in the region sees it. It is judged from the last 30 days: breaking a treaty makes an Oathbreaker, declaring war three times (or twice without making peace) a Warmonger. For a good name, ${esc(list(REP_HOW.map(([k,w])=>`${w} (${REP_NAME[k]})`)))}.</p></details></div>`;
}
/* the Overview: a card after the Embassies card (after the Gifts card, if that one is missing) */
dpOverview=(f=>function(now){
  const h=f.apply(this,arguments);try{const c=repCardHTML(now||Date.now());if(!c)return h;
    for(const a of ['data-v="embassies">Embassies</button></div></div>','data-v="gifts">Send a gift</button></div></div>'])if(h.includes(a))return h.replace(a,m=>m+c);
    return h.replace('<div class="dp-cards">',m=>m+c);}catch(e){return h;}
})(dpOverview);
/* Relations: each player's reputation beside its treaties */
tyChips=(f=>function(id){const h=f.apply(this,arguments);try{return h+repChip(id);}catch(e){return h;}})(tyChips);
/* the Treaties tab's forecast for a computer nation asks what the server will */
function repNeedOf(id){const r=repNation(id);return r?(REP_NEED[r.k]||0):0;}
function repNeedNote(id){const r=repNation(id);if(!r||!REP_NEED[r.k])return '';return ` (${REP_NEED[r.k]>0?REP_NEED[r.k]+' more':(-REP_NEED[r.k])+' less'} for a nation known as ${REP_NAME[r.k]})`;}
/* another nation's page: a section after Relations */
VL_SECS.splice(VL_SECS.findIndex(s=>s.k==='rel')+1,0,{k:'rep',t:'Reputation',d:'How the region judges your conduct: treaties, wars, gifts and missions'});
vsAdd('rep',(x,now)=>{
  if(!x||!x.n||x.npc)return '';const r=repNation(x.id,now);if(!r)return '';const t=REP_TONE[r.k],eff=repEffect(r.k);
  return `<section class="rep-visit"><p class="eyebrow">Reputation</p><p class="rep-line"><span class="chip rep-chip${t==='up'?' ok':t==='down'?' war':''}">${esc(REP_NAME[r.k])}</span> ${esc(repWhy(r.k,r.f))}</p>${eff?`<p class="hint">${esc(eff)}</p>`:''}</section>`;
});
HELP_EXT.push({k:'reputation',t:'Reputation',body:()=>`<p>Every player’s nation has a reputation that the whole region can see, on its page and in Relations, judged from its last 30 days. The first that fits is the one it has:</p>
  <ul><li><b>Oathbreaker</b>: broke a treaty. Computer nations sign nothing with it for 30 days.</li>
  <li><b>Warmonger</b>: declared war three times, or twice without making peace. Computer nations ask 10 more affinity before signing a treaty.</li>
${typeof caHere==='function'&&caHere('ca1')?`<li><b>Aggressor</b>: began a war without a casus belli. <b>Sabre-Rattler</b>: sent a casus belli that ended without a battle. Computer nations ask 10 more affinity of each before signing a treaty.</li>`:''}
  <li><b>Peacemaker</b>: made peace twice and declared no war. <b>Steadfast Ally</b>: answered two calls to arms. <b>Treaty Keeper</b>: has two treaties in force for two weeks or more. <b>Generous</b>: six gifts in two weeks (thanks and alliance treasury gifts count). <b>Well Connected</b>: two missions abroad. Computer nations ask 5 less affinity of each.</li>
  <li><b>Untested</b>: founded less than a week ago. <b>Isolationist</b>: no treaty, gift, mission or war in the last month. <b>Steady</b>: none of these.</li></ul>`});
function repProbe(){return {REP_KEYS,REP_NAME,REP_NEED,repFacts,repKey,repNation,repWhy,repEffect,repNeedOf};}


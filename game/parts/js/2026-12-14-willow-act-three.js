/* ───────── Letters from Willow Street, Act III (14 December 2026) ─────────
   Letters 17 to 24 (the story's text is in WS_STORY, the engine in "Letters from Willow Street: one citizen" and
   "reading a stored story"). Each answer brings WS_LAND3 land credits and a keepsake. Two letters do something on the
   map and between players, and finishing the story is told to the region:
   · letter XVIII, Rosa's Crossing: a nation that let Rosa Malin come home (rx open or visit) chooses a hex on its coast
     or border, and everyone's map shows a small lit star there (n.wsx {c, t}, shared);
   · letter XXII, the twin street: a nation that answered "twin" (tw twin) offers to twin its Willow Street with another
     nation's in the region (n.wtw {to, t}, shared; n.wst until 28 December 2026, a name the count of each war already
     had: whichever load rule ran last threw the other away, so every page load emptied the counts of a war under way). The other nation accepts by offering back. Once both point at each
     other, each game, once, adds Happiness +2, the Twinned streets stamp for Customise and a line on the nation page
     (n.wtw.ok, n.wtw.k: the stamp stays, whatever follows);
   · the story finished (n.wsf, shared, set by the engine): once the record is saved, the game asks the server for a
     system line in the region's chat (functions/regionchat.js, rcWillow, sys 'ws3'), a line like the welcome of a new
     nation that lasts as every line does.
   The Willow Street office (OFC_GIFT_SETS.willow) and the Music hall anthem style (anCvWhy) open with wsAct3Done(n). */
const WS_TWIN_FX={happy:2},WS_XK=17,WS_TK=21;

/* the shared records of other nations are believed only in their proper shape */
NORM_HOOKS.push((n,d)=>{
  const x=d&&d.wsx;
  if(x&&typeof x==='object'&&Number.isInteger(x.c)&&x.c>=0&&x.c<4e6&&Number.isInteger(x.t)&&x.t>=WS_ACT3_FROM)n.wsx={c:x.c,t:x.t};else delete n.wsx;
  /* a record saved before 28 December 2026 has its twin among the war counts, which belong to a player's id each */
  const y=d&&(d.wtw||d.wst),o={};
  if(y&&typeof y==='object'){
    if(typeof y.to==='string'&&/^[\w-]{1,128}$/.test(y.to)&&Number.isInteger(y.t)&&y.t>=WS_ACT3_FROM){o.to=y.to;o.t=y.t;if(Number.isInteger(y.ok)&&y.ok>=y.t)o.ok=y.ok;}
    if(y.k===1)o.k=1;}
  if(Object.keys(o).length)n.wtw=o;else delete n.wtw;
});

/* ── Rosa's Crossing ── */
const WSX={pick:false,msg:'',edge:{T:null,e:[]}};
function wsCrossDue(n){const w=n&&!n.npc?wsOf(n):null;return !!w&&w.c.length>WS_XK&&w.c[WS_XK].o>=0&&(w.x.rx==='open'||w.x.rx==='visit');}
/* a hex of the nation's own land with at least one side on the sea or on land that is not its own */
function wsEdge(T,mi,c){
  if(c==null||c<0||mi===undefined||T.owner[c]!==mi)return false;
  for(let k=0;k<6;k++){const j=MAP.nbr[c*6+k];if(j==null||j<0||T.owner[j]!==mi)return true;}
  return false;
}
/* the crossings on the map: every nation's that still stands on its own land */
function wsCrossings(T){
  const out=[];T=T||territory();
  T.list.forEach((x,i)=>{const w=x&&!x.npc&&x.n&&x.n.wsx;if(w&&T.owner[w.c]===i)out.push({c:w.c,i,x});});
  return out;
}
function wsCrossPick(){
  if(!S.nation||OBS)return;WSX.pick=true;WSX.msg='';S.mapSel=null;S.mapCell=null;S.mapTarget=null;
  const c=S.nation.wsx&&S.nation.wsx.c,T=territory(),mi=T.byId[myId()];
  try{centerMain(c!=null&&T.owner[c]===mi?c:cellOf(S.nation.loc),NEAR_Z);}catch(e){}
  go('map');
}
function wsCrossSet(c){
  const T=territory(),mi=T.byId[myId()];
  if(!wsEdge(T,mi,c)){WSX.msg=c>=0&&T.owner[c]===mi?'That hex is inside your land. Choose one on a coast or a border.':'Choose a hex of your own land, on a coast or a border.';return false;}
  const m=clone(S.nation),moved=!!m.wsx;m.wsx={c,t:Date.now()};WSX.pick=false;WSX.msg='';commit(m);
  toast(moved?`Rosa’s Crossing has moved to ${landName(c)}.`:`Rosa’s Crossing is on ${landName(c)}. A small star is lit there, on every map in the region.`);
  redrawMaps();return true;
}
MAP_CLICK.unshift(ctx=>{
  if(!WSX.pick||ctx.kind!=='main'||!S.nation)return false;
  if(ctx.cell==null||ctx.cell<0)return true;
  wsCrossSet(ctx.cell);return true;
});
MAP_PANEL_TOP.unshift(()=>{
  if(!WSX.pick||!S.nation)return '';
  return `<section class="mp-tools ws-xp"><p class="eyebrow">Letters from Willow Street · Rosa’s Crossing</p><h2 class="mp-h">Where does Rosa cross?</h2>
    <p>Select a hex of your own land on a coast or a border. A small lit star marks it on every map in the region, with Rosa Malin’s name on it.</p>
    ${WSX.msg?`<p class="err" role="alert">${esc(WSX.msg)}</p>`:''}
    <div class="row"><button type="button" class="btn ghost sm" data-act="ws-x-cancel">Cancel</button></div></section>`;
});
MAP_TIP.unshift(ctx=>{
  if((ctx.kind!=='main'&&ctx.kind!=='visit')||ctx.cell==null||ctx.cell<0)return null;
  if(WSX.pick&&ctx.kind==='main'){const T=territory();return wsEdge(T,T.byId[myId()],ctx.cell)?'Rosa’s Crossing goes here':null;}
  const T=territory(),w=wsCrossings(T).find(q=>q.c===ctx.cell);
  return w?`Rosa’s Crossing, ${w.x.n.name}: where Rosa Malin came home to Willow Street`:null;
});
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5);let L=[];try{L=wsCrossings(T);}catch(e){return;}
  if(WSX.pick&&M.kind==='main'){
    /* while choosing: every hex that may hold it, outlined */
    const mi=T.byId[myId()];if(WSX.edge.T!==T){const e=[];for(let c=0;c<T.owner.length;c++)if(T.owner[c]===mi&&wsEdge(T,mi,c))e.push(c);WSX.edge={T,e};}
    g.save();g.strokeStyle='rgba(246,201,69,.9)';g.lineWidth=1.6;
    for(const c of WSX.edge.e){const [px,py]=M.scr(c);if(M.off(px,py))continue;g.beginPath();g.arc(px,py,3.2*u,0,Math.PI*2);g.stroke();}
    g.restore();}
  g.lineJoin='round';g.lineCap='round';
  for(const q of L){const [px,py]=M.scr(q.c);if(M.off(px,py))continue;
    const top=py-12*u,star=new Path2D();
    for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=(k%2?2.4:5.6)*u,x=px+r*Math.cos(a),y=top+r*Math.sin(a);if(k)star.lineTo(x,y);else star.moveTo(x,y);}star.closePath();
    g.beginPath();g.arc(px,top,9*u,0,Math.PI*2);g.fillStyle='rgba(246,201,69,.28)';g.fill();
    g.beginPath();g.moveTo(px,py);g.lineTo(px,top+5*u);g.strokeStyle=M.col.sheet;g.lineWidth=4;g.stroke();g.strokeStyle=M.col.ink;g.lineWidth=1.6;g.stroke();
    g.strokeStyle=M.col.sheet;g.lineWidth=3;g.stroke(star);g.fillStyle='#d9dde2';g.fill(star);g.strokeStyle='#8b6d1e';g.lineWidth=1;g.stroke(star);}
}});

/* ── the twin street ── */
function wsTwinDue(n){const w=n&&!n.npc?wsOf(n):null;return !!w&&w.c.length>WS_TK&&w.c[WS_TK].o>=0&&w.x.tw==='twin';}
/* the nation a twin points at, when it points back */
function wsTwinOf(n,id){
  const t=n&&n.wtw;if(!t||!t.to)return null;const x=findNation(t.to);
  return x&&!x.npc&&x.n&&!x.n.npc&&x.n.wtw&&x.n.wtw.to===(id||myId())?x:null;
}
/* other nations of the region that offer to twin with this one, and this one has not answered */
function wsTwinOffers(n){
  const me=myId(),out=[];if(!n||n.npc)return out;let no={};try{no=JSON.parse(localStorage.getItem('ed-wstw-no')||'{}')||{};}catch(e){}
  try{for(const x of allNations()){if(!x||x.me||x.npc||!x.n||x.n.npc)continue;const t=x.n.wtw;
    if(!t||t.to!==me||(n.wtw&&n.wtw.to===x.id)||no[x.id]===t.t)continue;out.push(x);}}catch(e){}
  return out.slice(0,3);
}
function wsTwinChoices(){
  const out=[];try{for(const x of allNations())if(x&&!x.me&&!x.npc&&x.n&&!x.n.npc)out.push(x);}catch(e){}
  return out.sort((a,b)=>String(a.n.name).localeCompare(String(b.n.name)));
}
function wsTwinSend(id){
  const x=findNation(id);if(!S.nation||OBS||!x||x.me||x.npc)return;
  const was=wsTwinOf(S.nation),m=clone(S.nation);m.wtw={to:x.id,t:Date.now()};if(S.nation.wtw&&S.nation.wtw.k)m.wtw.k=1;commit(m);
  toast(x.n.wtw&&x.n.wtw.to===myId()?`You have accepted ${x.n.name}’s offer: the two Willow Streets are twinned.`:`The offer is sent. If ${x.n.name} offers back, the two Willow Streets are twinned.${was?` Your twinning with ${was.n.name} ends.`:''}`);
  setTimeout(()=>{try{wsTwinSettle();}catch(e){}},0);quietRender();
}
function wsTwinSettle(){
  const n=S.nation;if(!n||n.npc||OBS||(typeof PV!=='undefined'&&PV)||S.mode!=='world')return;const t=n.wtw;if(!t||!t.to||t.ok)return;
  const x=wsTwinOf(n);if(!x)return;
  const m=clone(n),now=Date.now();m.wtw={...t,ok:now,k:1};applyEffects(m,WS_TWIN_FX);
  m.log.unshift({t:now,k:'wstwin',a:x.id,b:x.n.name});m.log=m.log.slice(0,60);commit(m);
  toast(`Willow Street is twinned with Willow Street in ${x.n.name}. Happiness +2, and the Twinned streets stamp is yours in Customise.`);
}
setInterval(()=>{try{wsTwinSettle();}catch(e){}},30000);
logLine=(f=>function(l,n,id){return l&&l.k==='wstwin'?`Willow Street in ${n.capital||'the capital'} was twinned with Willow Street in ${l.b||'another nation'}.`:f.apply(this,arguments);})(logLine);
/* a new offer is told once */
let WS_TOLD='';
function wsTwinTell(){
  const L=wsTwinOffers(S.nation);if(!L.length)return;const k=L.map(x=>x.id+':'+x.n.wtw.t).join(',');if(k===WS_TOLD)return;
  let seen='';try{seen=localStorage.getItem('ed-wstw-told')||'';}catch(e){}WS_TOLD=k;if(seen===k)return;
  try{localStorage.setItem('ed-wstw-told',k);}catch(e){}
  toast(`${L[0].n.name} would like to twin its Willow Street with yours. The offer is on the Edicts page.`);
}
setInterval(()=>{try{if(S.nation&&!OBS)wsTwinTell();}catch(e){}},20000);

/* ── the story's map and twin steps on the Edicts page ── */
function wsActsHTML(n){
  if(!n||n.npc)return '';const out=[],busy=OBS?' disabled':'';
  for(const x of wsTwinOffers(n)){const cur=wsTwinOf(n);
    out.push(`<div class="ws-act3 ws-offer"><p><b>${esc(x.n.name)} would like to twin its Willow Street with yours.</b> Twinned streets give each nation Happiness +2 and a stamp for Customise.${cur?` Accepting ends your twinning with ${esc(cur.n.name)}.`:''}</p>
      <div class="row"><button type="button" class="btn sm" data-act="ws-tw-yes" data-id="${esc(x.id)}"${busy}>Accept</button><button type="button" class="btn ghost sm" data-act="ws-tw-no" data-id="${esc(x.id)}" data-t="${x.n.wtw.t}">Not now</button></div></div>`);}
  if(wsCrossDue(n)){const c=n.wsx&&n.wsx.c,T=territory(),here=c!=null&&T.owner[c]===T.byId[myId()];
    out.push(here?`<div class="ws-act3"><p><b>Rosa’s Crossing</b> is on ${esc(landName(c))}, lit on every map in the region.</p><div class="row"><button type="button" class="btn ghost sm" data-act="ws-x-show" data-c="${c}">Show it on the map</button><button type="button" class="btn ghost sm" data-act="ws-x-pick"${busy}>Move it</button></div></div>`
      :`<div class="ws-act3 ws-todo"><p><b>Rosa’s Crossing.</b> ${c!=null?'The hex where Rosa crossed is no longer yours. Choose another':'Choose where Rosa Malin crosses home to Willow Street'}: a hex of yours on a coast or a border, lit on every map in the region.</p><div class="row"><button type="button" class="btn sm" data-act="ws-x-pick"${busy}>Choose on the map</button></div></div>`);}
  const tw=wsTwinOf(n);
  if(tw)out.push(`<div class="ws-act3"><p><b>Twinned:</b> Willow Street, ${esc(n.capital)}, with Willow Street, ${esc(tw.n.capital||'')}${tw.n.capital?', ':''}<button type="button" class="linkish" data-act="visit" data-id="${esc(tw.id)}">${esc(tw.n.name)}</button>.</p></div>`);
  else if(wsTwinDue(n)){const C=wsTwinChoices(),to=n.wtw&&n.wtw.to,x=to&&findNation(to);
    out.push(`<div class="ws-act3${x?'':' ws-todo'}"><p><b>The twin street.</b> ${x?`Your offer to ${esc(x.n.name)} waits for them to offer back. You may offer another nation instead.`:'Offer to twin your Willow Street with another nation’s in the region. When they offer back, both nations get Happiness +2 and a stamp for Customise.'}</p>
      ${C.length?`<div class="row ws-tw"><label class="vh" for="ws-tw-to">Nation to twin with</label><select id="ws-tw-to">${C.map(y=>`<option value="${esc(y.id)}"${y.id===to?' selected':''}>${esc(y.n.name)}</option>`).join('')}</select><button type="button" class="btn sm" data-act="ws-tw-send"${busy}>${x?'Send the offer again':'Send the offer'}</button></div>`:'<p class="hint">There is no other nation in the region to twin with yet.</p>'}</div>`);}
  return out.length?`<div class="ws-acts">${out.join('')}</div>`:'';
}
/* what still asks something of the player (an offer, a place to choose) stands on the Edicts page itself; all of it is on
   the story's own page (2026-12-31-edict-page.js) */
issuesView=(f=>function(v,now){
  const h=f.apply(this,arguments),n=S.nation;if(!n||n.npc)return h;let a='';try{a=wsActsHTML(n);}catch(e){}
  return /ws-offer|ws-todo/.test(a)?h.replace('<div class="issue-meta">',()=>`<section class="ws-strip" aria-label="Letters from Willow Street">${a}</section><div class="issue-meta">`):h;
})(issuesView);
/* straight after the answer: the step to take now */
resultView=(f=>function(){
  const h=f.apply(this,arguments),r=S.result,k=r?wsK(r.id):-1,n=S.nation;
  if((k!==WS_XK&&k!==WS_TK)||!n)return h;let a='';
  try{if(k===WS_XK&&wsCrossDue(n)&&!n.wsx)a=`<p class="ws-next"><button type="button" class="btn sm" data-act="ws-x-pick">Choose Rosa’s Crossing on the map</button></p>`;
    if(k===WS_TK&&wsTwinDue(n)&&!wsTwinOf(n))a=`<p class="hint ws-next">The twin street: choose the nation to offer it to on the Edicts page, under Letters from Willow Street.</p>`;}catch(e){}
  return a?h.replace(/(<div class="ws-out">[\s\S]*?)(<\/div>)/,(m,b,c)=>b+a+c):h;
})(resultView);
/* the twin street on the nation page others see */
visitView=(f=>function(now){
  const h=f.apply(this,arguments);if(!S.visit)return h;const x=findNation(S.visit);if(!x||x.me||x.npc||!x.n)return h;
  let tw=null;try{tw=wsTwinOf(x.n,x.id);}catch(e){}if(!tw)return h;
  const card=`<p class="ws-twin-line">Willow Street, ${esc(x.n.capital||'')}, is twinned with Willow Street, ${esc(tw.n.capital||'')}${tw.n.capital?', ':''}${tw.me?`<b>${esc(tw.n.name)}</b>`:`<button type="button" class="linkish" data-act="visit" data-id="${esc(tw.id)}">${esc(tw.n.name)}</button>`}.</p>`;
  const at=h.indexOf('<div class="nation-grid vs-top">');return at<0?h+card:h.slice(0,at)+card+h.slice(at);
})(visitView);
document.addEventListener('click',e=>{
  const b=e.target&&e.target.closest&&e.target.closest('[data-act]');if(!b||!S.nation)return;const a=b.dataset.act;
  if(a==='ws-x-pick'){if(!OBS)wsCrossPick();return;}
  if(a==='ws-x-cancel'){WSX.pick=false;WSX.msg='';updateMapPanel();redrawMaps();return;}
  if(a==='ws-x-show'){const c=+b.dataset.c;if(Number.isSafeInteger(c)){try{centerMain(c,NEAR_Z+1);}catch(x){}S.mapSel=null;S.mapCell=c;S.mapTarget=null;go('map');}return;}
  if(a==='ws-tw-send'){const s=document.getElementById('ws-tw-to');if(s&&s.value)wsTwinSend(s.value);return;}
  if(a==='ws-tw-yes'){wsTwinSend(b.dataset.id);return;}
  if(a==='ws-tw-no'){try{const no=JSON.parse(localStorage.getItem('ed-wstw-no')||'{}')||{};no[b.dataset.id]=+b.dataset.t;localStorage.setItem('ed-wstw-no',JSON.stringify(no));}catch(x){}quietRender();return;}
});

/* ── the region is told: a system line in its chat when a nation of it finishes the story ──
   The game asks once, after a save that holds n.wsf (localStorage edictum.rgc.ws3.<uid>, the time the story ended);
   the server checks the record and writes the line, or answers why not (functions/regionchat.js, rcWillow). A refusal
   is final; a lost connection tries again at a save a minute or more later. */
const WS_ASK_AGE=7*DAY;
function wsChatAsk(){
  try{
    const n=S.nation,me=S.uid,now=Date.now();
    if(!n||!me||S.mode!=='world'||OBS||PV||!S.db||RGC.ws3Busy||now-(RGC.ws3At||0)<60000||!wsAct3Done(n)||now-n.wsf>WS_ASK_AGE)return;
    const k='edictum.rgc.ws3.'+me;if(rgcLS(k)===String(n.wsf))return;
    RGC.ws3Busy=true;RGC.ws3At=now;const f=n.wsf;
    rgcCivic({op:'rcWillow'}).then(()=>rgcLS(k,f),e=>{if(e&&e.details&&e.details.code)rgcLS(k,f);}).finally(()=>{RGC.ws3Busy=false;});
  }catch(e){RGC.ws3Busy=false;}
}
window.addEventListener('edictum:saved',()=>setTimeout(wsChatAsk,0));
/* the line as the chat reads it (sys 'ws3', ans: the letters answered) and draws it: a card from the system, as the
   milestone's and the Council's are ("System · Letters from Willow Street", an envelope on the badge, the blue-black
   ink of the story's accent), naming the nation, whose page its name opens, and its place among the nations of the
   chat's region that have finished the story (k: 1st, 2nd … 939,383rd, each region numbered by the server). Its menu
   reacts to it; the nation itself and staff remove it */
rgcLineOf=(f=>function(d,w){const o=f.apply(this,arguments);try{const v=d.data()||{};
  if(!w&&v.sys==='ws3'&&!o.sys){o.sys='ws3';o.ans=Number.isInteger(v.ans)&&v.ans>=0&&v.ans<=WS_N?v.ans:-1;o.k=Number.isInteger(v.k)&&v.k>0?v.k:0;}}catch(e){}return o;})(rgcLineOf);
const wsOrd=k=>fmt0(k)+ordinal(k).slice(String(k).length);
const wsChatReg=()=>{let R=null;try{R=rgcChatR();}catch(e){}return String((R?R.name:REGION)||'').replace(/^The /,'the ');};
const WS_CHAT_IC='<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="6" width="18" height="12.5" rx="1.6"/><path d="M3.6 6.8L12 13l8.4-6.2"/></g></svg>';
function wsChatLine(m,by,me,mod){
  const i=esc(m.id),x=by&&by.get(m.a),mine=m.a===me,nm=x?x.n.name:m.nm,when=`${fmtDate(m.t)}, ${fmtTime(m.t)}`;
  const who=x&&!x.npc&&!mine?`<button type="button" class="linkish rgc-nm" data-act="visit" data-id="${esc(m.a)}">${esc(nm)}</button>`:`<b class="rgc-nm">${esc(nm)}</b>`;
  const ans=m.ans>=0?`, with ${m.ans===WS_N?'all':fmt0(m.ans)+' of'} ${WS_N} letters answered`:'';
  const open=RGC.menu===m.id,myRx=m.rv&&m.rv[me]||'';
  const items=(!OBS?`<div class="rgc-rxp" role="group" aria-label="React">${RGC_RX.map(([k,e,l])=>`<button type="button" role="menuitem" data-rgc="react" data-id="${i}" data-k="${k}" aria-pressed="${myRx===k}" aria-label="${esc(l)}" title="${esc(l)}">${e}</button>`).join('')}</div>`:'')
    +(mine||mod?`<button type="button" role="menuitem" class="rgc-danger" data-rgc="del-ask" data-id="${i}">${mine?'Delete':'Remove the line'}</button>`:'');
  const menu=items?`<div class="rgc-mw"><button type="button" class="rgc-more" data-rgc="menu" data-id="${i}" aria-expanded="${open}" aria-haspopup="menu" aria-label="Options for the system message"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="5.5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="18.5" cy="12" r="1.7" fill="currentColor"/></svg></button>${open?`<div class="rgc-menu" role="menu">${items}</div>`:''}</div>`:'';
  return `<li class="rgc-l rgc-sys rgc-cast ws3-chat${mine?' me':''}${RGC.goto===m.id?' flash':''}" data-id="${i}"><p class="rgc-sh"><span>System · Letters from Willow Street</span><time datetime="${new Date(m.t).toISOString()}" title="${esc(when)}">${esc(fmtTime(m.t))}</time></p>`
    +`<div class="rgc-sw"><span class="mflag sm rgc-gearfl ws3-fl" aria-hidden="true">${WS_CHAT_IC}</span><p class="rgc-x rgc-sx">${who} ${m.k>0?`is the <b class="ws3-k">${wsOrd(m.k)}</b> nation in ${esc(wsChatReg())} to finish Letters from Willow Street`:'has read the last letter from Willow Street'}${ans}. The street’s file is closed.</p>${menu}</div>`
    +`${rgcRxs(m,me)}${RGC.ask&&RGC.ask.id===m.id?rgcAsk(m,'System',false):''}</li>`;
}
rgcLine=(f=>function(m,run,by,me,mod){if(m&&m.sys==='ws3')return wsChatLine(m,by,me,mod);return f.apply(this,arguments);})(rgcLine);

/* ── the Act III keepsakes: a "Delivered, late" stamp, an envelope for the flag, a blue-black ink accent, franking
   marks, a postmark round the motto, an airmail frame, the title "the Unforgotten" and a pillar box by the capital;
   and the Twinned streets stamp, for a twin street ── */
czStampArt=(f=>function(s){
  if(s==='s-delivered')return '<span class="cz-enx cz-enx-dlv">Delivered<span>forty-one years late</span></span>';
  if(s==='s-twinned')return '<span class="cz-enx cz-enx-twin">Twinned<span>Willow Street</span></span>';
  return f.apply(this,arguments);})(czStampArt);
function wsEnvelope(c,d,flat){
  const L=(p,w)=>`<path d="${p}" fill="none" stroke="${d}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return czSil([['M12,28H88V76H12Z',0]],c,d,flat)+L('M13,29L50,57L87,29',3.2)+L('M13,75L41,51',2.4)+L('M87,75L59,51',2.4);
}
czEmblemSVG=(f=>function(e,x,y,r,col){if(e!=='e-envelope')return f.apply(this,arguments);const s=r/40;return `<g transform="translate(${(x-50*s).toFixed(2)},${(y-50*s).toFixed(2)}) scale(${s.toFixed(4)})">${wsEnvelope(col,'rgba(0,0,0,.28)',1)}</g>`;})(czEmblemSVG);
czPatSVG=(f=>function(p,seed,mini){
  if(p!=='p-franking')return f.apply(this,arguments);
  const id='czp'+(++czSeq),wave=y=>`<path d="M40,${y}q6,-4 12,0t12,0t12,0t12,0t12,0"/>`,mark=(x,y)=>`<g transform="translate(${x},${y})"><circle cx="20" cy="20" r="15"/><circle cx="20" cy="20" r="10.5" stroke-dasharray="2 2.6"/>${wave(12)+wave(18)+wave(24)+wave(30)}</g>`;
  return `<svg class="czp${mini?' mini':''}" viewBox="0 0 1000 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"><defs><pattern id="${id}" width="200" height="100" patternUnits="userSpaceOnUse">${mark(4,6)+mark(104,56)}</pattern></defs><rect width="1000" height="320" fill="url(#${id})" stroke="none"/></g></svg>`;
})(czPatSVG);
CZ_FR['f-airmail']=[14,14,272];
czFrameArt=(f=>function(fr,H,id){
  if(fr!=='f-airmail')return f.apply(this,arguments);
  const q=v=>(+v).toFixed(1);
  return [`<defs><pattern id="${id}am" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="26" fill="#c8323a"/><rect x="13" width="9" height="26" fill="#2b4f9e"/></pattern></defs>`
    +`<rect width="300" height="${q(H)}" class="czf-sheet"/><rect width="300" height="${q(H)}" fill="url(#${id}am)"/><rect x="8" y="8" width="284" height="${q(H-16)}" class="czf-sheet"/>`,''];
})(czFrameArt);
const WS_PILLAR='<path d="M50,47V24Q50,16 57,16Q64,16 64,24V47Z" fill="#c8323a" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M48.5,24H65.5" stroke="currentColor" stroke-width="1.4"/><path d="M53.5,29H60.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M48,47H66" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';
pnSVG=(f=>function(id,n){const h=f.apply(this,arguments);return id==='pn-pillarbox'?h.replace('</svg>',()=>WS_PILLAR+'</svg>'):h;})(pnSVG);
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const g=M.g,T=M.T,u=clamp(0.85+0.1*M.s,0.9,1.5),boxes=M.boxes||[];g.lineCap='round';g.lineJoin='round';
  T.list.forEach((x,i)=>{if(!T.count[i]||x.npc)return;let pin='';try{pin=cz(x.n).pn;}catch(e){}if(pin!=='pn-pillarbox')return;
    const [px,py]=M.scr(x.cap);if(M.off(px,py))return;const bx=px+12*u;let by=py+9*u,top=by-17*u;
    for(let k=0;k<4&&boxes.some(q=>q.x<bx+10*u&&bx-3<q.x+q.w&&q.y<by&&top-3<q.y+q.h);k++){by+=6;top+=6;}
    const box=new Path2D(),w=7*u;box.moveTo(bx,by);box.lineTo(bx,top+w/2);box.arc(bx+w/2,top+w/2,w/2,Math.PI,0);box.lineTo(bx+w,by);box.closePath();
    g.strokeStyle=M.col.sheet;g.lineWidth=4;g.stroke(box);g.fillStyle='#c8323a';g.fill(box);g.strokeStyle=M.col.ink;g.lineWidth=1.2;g.stroke(box);
    g.beginPath();g.moveTo(bx+1.6*u,top+w*0.95);g.lineTo(bx+w-1.6*u,top+w*0.95);g.strokeStyle='#fff';g.lineWidth=1.3;g.stroke();});
}});
UNLOCK_SOURCES.push({earned:n=>n&&n.wtw&&n.wtw.k===1?['s-twinned']:[],
  how:id=>id==='s-twinned'?`Twin your Willow Street with another nation’s: an answer to letter ${roman(WS_TK+1)} from Willow Street offers it, and any nation may accept an offer.`:null});

/* the browser tests' window into it */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.WS3=()=>({WS_ACT2,WS_LAND3,WS_LAND_OK,WS_TWIN_FX,WSX,wsAct3Done,wsDoneAt,wsCrossDue,wsEdge,wsCrossings,wsCrossSet,wsTwinDue,wsTwinOf,wsTwinOffers,wsTwinSend,wsTwinSettle,wsChatAsk,wsChatLine,chatLine:(...a)=>rgcLine(...a),wsActsHTML,wsVoiceOf,wsAddr,
  art:()=>({stamp:czStampArt,emblem:czEmblemSVG,pat:czPatSVG,framed:czFramed,pin:pnSVG,flag:flagSVG}),unlocksOf,office:n=>typeof OFC_GIFT_SETS!=='undefined'&&!!OFC_GIFT_SETS.willow&&!!OFC_GIFT_SETS.willow.has(n),anWhy:(n,st)=>typeof anCvWhy==='function'?anCvWhy(st,n):null});}catch(e){}

/* ───────── Letters from Willow Street, Act III: numbered after every edict before them ─────────
   ws-17 to ws-24 (see "Letters from Willow Street: one citizen"). Edicts written later go after this line. */
if(typeof wsPush==='function')wsPush(WS_ACT2,WS_N);

/* ───────── the Foreign Exchange Bureau at work: gold in the vault, tourists and migrants (12 December 2026) ─────────
   The owner picked two of the ideas for tying the Bureau into the rest of the game (4 and 21 of the list):
   · THE GOLD VAULT. Gold bars from the Treasury (n.au, the gold section) can be put into the Central Bank's vault and
     taken out again: n.cbv {v: whole bars, at most FXV_MAX; t: when it last changed}. Each FXV_PER bars add a point of
     monetary credibility, FXV_TOP at most, while a finished Central Bank stands among the nation's own cities. The daily
     currency job reads the vault from the shared record (jobs/fx/engine.mjs vaultBars/vaultPts), and cuPolicySignal adds
     cuVaultPts, so the Bureau's policy signal and the job agree (test/fx-vault.test.mjs). Three edicts about a missing
     gold reserve now cost real bars when the vault holds some (FXV_LOSS), each by the choice made.
   · TOURISTS AND MIGRANTS follow the published rate (cuE, the day's copy every player of the region reads; neutral
     before a currency is rated). A currency below middling strength (50) is cheap for visitors: tourists spend goods
     into the stockpile (STOCK_ADDS, a share of the economy's size, more with Tourism) and the Statistics page counts
     more tourist arrivals. One above it draws migrants for its wages: it adds to the nation's appeal to migrants
     (migAppeal, up to FXT_PULL at strength 100), which the migration model already turns into arrivals. */

/* ── the vault and travel: pure helpers (test/fx-vault.test.mjs evaluates this block on its own, with clamp) ── */
const FXV_PER=10,FXV_TOP=10,FXV_MAX=100;
const FXT_GOODS=0.2,FXT_ARR=0.6,FXT_PULL=8;
/* whether a record shows a finished Central Bank among its own cities: jobs/fx/engine.mjs hasCentralBank */
function cuVaultBank(n,now){
  return Array.isArray(n&&n.cities)&&n.cities.some(c=>!!c&&typeof c==='object'&&!Array.isArray(c)&&Array.isArray(c.b)
    &&c.b.some(b=>!!b&&typeof b==='object'&&!Array.isArray(b)&&b.k==='cbank'&&Number.isFinite(b.d)&&b.d<=now));
}
/* the whole bars in a record's vault: jobs/fx/engine.mjs vaultBars */
function cuVaultBars(n){
  const c=n&&n.cbv&&typeof n.cbv==='object'&&!Array.isArray(n.cbv)?n.cbv:null,v=c&&typeof c.v==='number'&&Number.isFinite(c.v)?Math.floor(c.v):0;
  return clamp(v,0,FXV_MAX);
}
/* the points of monetary credibility the vault adds: jobs/fx/engine.mjs vaultPts, only while a Central Bank stands */
function cuVaultPts(n,now){return cuVaultBank(n,now)?Math.min(FXV_TOP,Math.floor(cuVaultBars(n)/FXV_PER)):0;}
/* what a published entry e ({s: strength 0 to 100}) means for travel, with the nation's Tourism (0 to 100): w how cheap
   the currency is for visitors (0 at strength 50 and above, 1 at 0), m how strongly it draws migrants (0 at 50 and below,
   1 at 100); goods the tourists' spending a day for each point of the economy's size, arr the tourist arrivals'
   multiplier, pull what it adds to the appeal to migrants */
function fxTravel(e,tour){
  const s=e&&typeof e.s==='number'&&Number.isFinite(e.s)?clamp(e.s,0,100):50,t=clamp(typeof tour==='number'&&Number.isFinite(tour)?tour:50,0,100);
  const w=clamp((50-s)/50,0,1),m=clamp((s-50)/50,0,1);
  return {s,w,m,goods:FXT_GOODS*w*(0.5+t/200),arr:1+FXT_ARR*w,pull:FXT_PULL*m};
}
/* ── the vault and travel: end of pure helpers ── */

/* the published entry of a nation's currency (a union member's is its issuer's), or null */
function fxEntryOf(id){try{return typeof cuE==='function'&&id?cuE(id):null;}catch(e){return null;}}
function fxTravelOf(id,n){return fxTravel(fxEntryOf(id),n&&n.s?n.s.tour:50);}

/* ── tourists: goods into the stockpile, and more arrivals in the statistics ── */
/* the goods a nation's tourists spend a day (its own, the player's: what the stockpile gains) */
function fxTouristGoods(n){
  if(!n||n.npc)return 0;
  let E;try{E=economy();}catch(e){return 0;}
  const i=E.byDoc.get(n);if(i===undefined)return 0;const x=E.T.list[i];if(!x||x.npc)return 0;
  const t=fxTravelOf(x.id,n);if(!(t.goods>0))return 0;
  let z=0;try{z=econSize(x);}catch(e){z=0;}
  const g=Math.round(t.goods*Math.max(0,+z||0)*10)/10;return g>=0.1?g:0;
}
STOCK_ADDS.push(n=>{const g=fxTouristGoods(n);return g>0?{goods:g}:null;});
rbdParts=(f=>function(n,r){
  const P=f.apply(this,arguments);
  try{if(P&&r==='goods'&&Array.isArray(P.stock)){const g=fxTouristGoods(n);if(g>0){let nm='currency';try{nm=cuOf(n).nm;}catch(e){}P.stock.push([`Tourists, drawn by the cheap ${nm}`,g]);}}}catch(e){}
  return P;
})(rbdParts);
/* the multiplier of a nation's tourist arrivals (Statistics, Culture) */
function fxArrivals(x){if(!x||!x.n)return 1;return fxTravelOf(x.me?myId():x.id,x.n).arr;}

/* ── migrants: a strong currency adds to the appeal to migrants (the migration model, near the start) ── */
function fxMigPull(x){if(!x||!x.n)return 0;return fxTravelOf(x.me?myId():x.id,x.n).pull;}
migAppeal=(f=>function(x,T,i){const a=f.apply(this,arguments);let p=0;try{p=fxMigPull(x);}catch(e){p=0;}return a+p;})(migAppeal);
/* the line the Statistics page's migration tab shows */
function fxMigRow(id,n){
  const t=fxTravelOf(id,n);let nm='currency';try{nm=cuOf(n).nm;}catch(e){}
  if(t.pull>0)return [`Pull of the ${esc(nm)}`,`+${fmt1(t.pull)} appeal, for its wages`];
  if(t.w>0)return [`Pull of the ${esc(nm)}`,'None: it is cheap, which draws tourists instead'];
  return null;
}

/* the rates arrive once a session (cuLoad keeps the day's copy in this browser), so tourists and migrants have them
   without a visit to the Bureau first: a few seconds after the start, then every ten minutes (a timer of its own: the
   nation-speed tick wrapper must stay the last of tick's) */
function fxLoadSoon(){try{if(S.nation&&typeof cuLoad==='function')cuLoad();}catch(e){}}
setTimeout(fxLoadSoon,4000);setInterval(fxLoadSoon,600e3);

/* ── the vault: putting gold in and taking it out ── */
const fxBars=q=>`${q===1?'bar':'bars'}`;
/* why a move of q bars ('in' or 'out') cannot be made, or '' */
function fxvWhy(n,dir,q,now){
  if(!n)return 'Found a nation first.';
  if(!Number.isInteger(q)||q<1)return 'Enter a whole number of gold bars.';
  const v=cuVaultBars(n);
  if(dir==='out')return v<1?'The vault is empty.':q>v?`The vault holds ${v} gold ${fxBars(v)}.`:'';
  if(!cuVaultBank(n,now))return 'The vault opens with a Central Bank. Build one in one of your cities first.';
  if(v>=FXV_MAX)return `The vault is full: it holds ${FXV_MAX} bars, and more would add nothing.`;
  if(v+q>FXV_MAX)return `The vault holds at most ${FXV_MAX} bars: there is room for ${FXV_MAX-v} more.`;
  const h=rareNow(n,'gold',now);if(h+1e-9<q)return `The Treasury holds ${fmtStock(h)} gold ${fxBars(Math.floor(h+1e-9))}.`;
  return '';
}
function fxvMove(dir){
  const n0=S.nation,now=Date.now();if(!n0)return;
  const el=document.getElementById('fxv-amt'),raw=el?el.value:S.fxvAmt,q=Number(String(raw==null?'':raw).trim());
  const why=fxvWhy(n0,dir,q,now);if(why){S.fxvMsg=why;render();return;}
  const n=clone(n0),v=cuVaultBars(n0),v1=dir==='in'?v+q:v-q,p0=cuVaultPts(n0,now);
  rareAdd(n,'gold',dir==='in'?-q:q);
  if(v1>0)n.cbv={v:v1,t:now};else delete n.cbv;
  const p1=cuVaultPts(n,now),dp=p1-p0;
  const text=`${q} gold ${fxBars(q)} ${dir==='in'?'put into':'taken out of'} the Central Bank’s vault, which now holds ${v1}.${dp?` Monetary credibility ${dp>0?'+':'−'}${Math.abs(dp)} ${Math.abs(dp)===1?'point':'points'} from the next publication.`:''}`;
  n.cuJournal=(Array.isArray(n.cuJournal)?n.cuJournal:[]).concat({t:now,title:'The gold vault',text}).slice(-8);
  S.fxvAmt=String(q);S.fxvMsg='';commit(n);saveSoon();render();toast(text);
}
document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('[data-act^="fxv-"]');if(!el||!S.nation)return;
  const a=el.dataset.act;if(a==='fxv-in')fxvMove('in');else if(a==='fxv-out')fxvMove('out');
  else if(a==='fxv-fill'){const n=S.nation,now=Date.now(),v=cuVaultBars(n),h=Math.floor(rareNow(n,'gold',now)+1e-9),q=Math.max(0,Math.min(FXV_MAX-v,h));S.fxvAmt=String(q||1);S.fxvMsg='';render();}});
document.addEventListener('input',e=>{const t=e.target;if(t&&t.id==='fxv-amt'){S.fxvAmt=t.value;}});

/* ── edicts about a missing gold reserve cost real bars when the vault holds some ── */
/* the bars lost (v the vault, O the option chosen): melting the iron bars into girders loses a quarter (painting them
   keeps the count, at the price in corruption the edict already asks); leaving the gold in the minister's garden shed
   loses a tenth; the showman's vanishing trick takes 40, unless the minister is given a week, when 38 come back */
const FXV_LOSS={
  'fin-gold-bars':(v,O)=>O&&O.m&&O.m.iron?Math.max(1,Math.floor(v/4)):0,
  'sk-fin-cheese':(v,O)=>O&&O.keep?Math.max(1,Math.floor(v/10)):0,
  'sk-tr-showman-vanish':(v,O)=>O&&O.keep?2:40
};
COMMIT_HOOKS.push((n,old,now)=>{
  if(!old||!n||n.npc)return [];
  const prev=(old.answered||[]).slice(-1)[0],last=(n.answered||[]).slice(-1)[0];
  if(!last||!(last.o>=0)||!FXV_LOSS[last.id]||prev&&last.t===prev.t&&last.id===prev.id)return [];
  const v=cuVaultBars(n);if(!v)return [];
  const is=typeof ISSUE_BY_ID==='object'&&ISSUE_BY_ID?ISSUE_BY_ID[last.id]:null,O=is&&Array.isArray(is.o)?is.o[last.o]:null;
  const lose=clamp(Math.floor(FXV_LOSS[last.id](v,O)||0),0,v);if(!lose)return [];
  if(v-lose>0)n.cbv={v:v-lose,t:now};else delete n.cbv;
  const title=String(is&&is.t||'The gold reserve').slice(0,80),text=`The Central Bank’s vault lost ${lose} gold ${fxBars(lose)}, and now holds ${v-lose}.`;
  if(Array.isArray(n.log)){n.log.unshift({t:now,k:'vault',a:String(lose),b:title});n.log=n.log.slice(0,60);}
  n.cuJournal=(Array.isArray(n.cuJournal)?n.cuJournal:[]).concat({t:now,title,text}).slice(-8);
  return [text];
});
logLine=(f=>function(l,n){if(l&&l.k==='vault'){const q=Math.max(0,parseInt(l.a,10)||0);return `The Central Bank’s vault lost ${q} gold ${fxBars(q)}${l.b?` (${l.b})`:''}.`;}return f.apply(this,arguments);})(logLine);

/* the record keeps its vault: whole bars from 0 to FXV_MAX, and the time it last changed */
NORM_HOOKS.push((n,d)=>{const c=d&&d.cbv;if(!c||typeof c!=='object'||Array.isArray(c))return;const v=Number(c.v),t=Number(c.t);
  if(Number.isFinite(v)&&v>=1&&Number.isFinite(t)&&t>0)n.cbv={v:Math.min(FXV_MAX,Math.floor(v)),t:Math.min(t,Date.now()+DAY)};});

/* ── on the Bureau's page: the vault, and tourists and migrants, below "The … at work" ── */
function fxVaultHTML(n,now){
  const bank=cuVaultBank(n,now),v=cuVaultBars(n),pts=cuVaultPts(n,now),h=rareNow(n,'gold',now),hw=Math.floor(h+1e-9),c=cuOf(n);
  const intro=`<p>Gold bars in the Central Bank’s vault back the ${esc(c.nm)}. Every ${FXV_PER} bars add a point of monetary credibility, up to ${FXV_TOP} points with ${FXV_MAX} bars, from the next daily publication. They stay yours: take them out whenever you need the gold, and the points go with them.</p>`;
  const head=`<section class="section fxv paper" id="fxv"><h2 class="h2">The gold vault</h2>`;
  if(!bank&&!v)return head+intro+`<p class="hint">${esc(n.name)} has no Central Bank yet, so the vault is closed. The Central Bank is a city building.</p><p><button type="button" class="btn ghost" data-act="go" data-v="cities">Your cities</button></p></section>`;
  const ticks=Array.from({length:FXV_MAX/FXV_PER-1},(_,k)=>`<span style="left:${(k+1)*FXV_PER/FXV_MAX*100}%"></span>`).join('');
  const next=v<FXV_MAX?(pts+1)*FXV_PER-v:0,amt=S.fxvAmt!=null&&S.fxvAmt!==''?S.fxvAmt:String(Math.max(1,Math.min(FXV_PER,hw,Math.max(1,FXV_MAX-v))));
  return head+intro+`<div class="fxv-fig"><div class="fxv-bar" role="img" aria-label="${v} of ${FXV_MAX} gold bars in the vault"><i style="width:${v/FXV_MAX*100}%"></i>${ticks}</div>
    <p class="fxv-n"><b>${v}</b> of ${FXV_MAX} bars · <b>+${pts}</b> monetary credibility${bank?'':' (none while no Central Bank stands)'}</p></div>
    ${bank?'':`<p class="war-msg">No finished Central Bank stands, so the ${v} ${fxBars(v)} in the vault count for nothing. Take them back to the Treasury, or build a Central Bank.</p>`}
    <p class="hint">${bank?(next?`${next} more ${fxBars(next)} for the next point. `:'The vault is full: more gold would add nothing. '):''}The Treasury holds ${fmtStock(h)} gold ${fxBars(hw)}.</p>
    <div class="row fxv-ctl"><label class="lbl" for="fxv-amt">Gold bars</label><input class="input fxv-amt" id="fxv-amt" type="number" min="1" max="${FXV_MAX}" step="1" inputmode="numeric" value="${esc(amt)}">
      <button type="button" class="btn" data-act="fxv-in">Put into the vault</button><button type="button" class="btn ghost" data-act="fxv-out">Take out</button>${bank&&hw>0&&v<FXV_MAX?`<button type="button" class="linkish small" data-act="fxv-fill">As many as fit</button>`:''}</div>
    ${S.fxvMsg?`<p class="war-msg" role="alert">${esc(S.fxvMsg)}</p>`:''}
    <p class="hint">A scandal over a missing gold reserve can cost bars from the vault.</p></section>`;
}
function fxTravelHTML(n,e){
  const c=cuOf(n),t=fxTravel(e,n.s&&n.s.tour),how=`Below a strength of 50, a currency is cheap for visitors and tourists come to spend; above it, migrants come for its wages, up to +${FXT_PULL} appeal to migrants at 100.`;
  const head=`<section class="section fxt paper" id="fxt"><h2 class="h2">Tourists and migrants</h2>`,btn=`<p><button type="button" class="btn ghost" data-act="st-open" data-id="${esc(myId())}" data-k="migration">Migration statistics</button></p>`;
  if(!e)return head+`<p>${how} The ${esc(c.nm)} has no published rate yet, so neither has begun.</p></section>`;
  const s=Math.round(t.s);let body;
  if(t.w>0){const g=fxTouristGoods(n);body=`<p>At an economic strength of <b>${s}/100</b>, the ${esc(c.nm)} is cheap for visitors. Tourists spend <b>${fmtAmt(g)} goods a day</b> into your stockpile, and tourist arrivals are <b>${Math.round((t.arr-1)*100)}% higher</b>. The weaker the ${esc(c.nm)}, the more of them come, and a higher Tourism score (${Math.round(n.s.tour)}) brings more.</p>`;}
  else if(t.m>0)body=`<p>At an economic strength of <b>${s}/100</b>, the ${esc(c.nm)} pays wages worth having abroad. It adds <b>+${fmt1(t.pull)}</b> to ${esc(n.name)}’s appeal to migrants, and the stronger it grows, the more it adds.</p>`;
  else body=`<p>At an economic strength of exactly 50, the ${esc(c.nm)} neither draws tourists nor migrants.</p>`;
  return head+body+`<p class="hint">${how} Both follow each day’s publication.</p>`+btn+'</section>';
}
cuConnections=(f=>function(n,e,now){const h=f.apply(this,arguments);let x='';try{x=fxVaultHTML(n,now||Date.now())+fxTravelHTML(n,e);}catch(er){x='';}return h+x;})(cuConnections);
/* the Bureau's account of how it sets rates */
cuHow=(f=>function(){const h=f.apply(this,arguments),k='<div class="tbl-wrap"><table class="tbl cu-tiers">',i=h.indexOf(k);if(i<0)return h;
  return h.slice(0,i)+`<p><b>Gold, tourists and migrants.</b> Gold bars in a Central Bank’s vault add a point of monetary credibility for every ${FXV_PER}, up to ${FXV_TOP} with ${FXV_MAX} bars, while the bank stands. A currency below a strength of 50 is cheap for visitors: tourists spend goods into the stockpile, more the weaker it is and the higher the nation’s Tourism. One above 50 draws migrants for its wages, up to +${FXT_PULL} appeal to migrants at 100.</p>`+h.slice(i);})(cuHow);

/* ── elsewhere: the gold card, the Central Bank, How to play ── */
RARE_FN.gold.bd=(f=>function(n,now){const h=f.apply(this,arguments);try{const v=cuVaultBars(n),bank=cuVaultBank(n,now);if(!v&&!bank)return h;
  return h+`<p class="rbd-note">${v?`The Central Bank’s vault holds ${v} more gold ${fxBars(v)}, `:'The Central Bank’s vault is empty, '}${bank?`adding ${cuVaultPts(n,now)} to monetary credibility.`:'counting for nothing without a Central Bank.'} <button type="button" class="linkish small" data-act="go" data-v="exchange">The vault, at the Foreign Exchange Bureau</button></p>`;}catch(e){return h;}})(RARE_FN.gold.bd);
bldTop=(f=>function(k,n){const h=f.apply(this,arguments);if(k!=='cbank'||!n)return h;try{const v=cuVaultBars(n);
  return h+`<p class="hint fxv-bt">Its vault ${v?`holds ${v} gold ${fxBars(v)}, adding ${cuVaultPts(n,Date.now())} to monetary credibility`:'takes gold bars from the Treasury: every 10 add a point of monetary credibility'}. <button type="button" class="linkish small" data-act="go" data-v="exchange">The vault</button></p>`;}catch(e){return h;}})(bldTop);
{const H=HELP_EXT.find(h=>h&&h.k==='currency');if(H&&typeof H.body==='function')H.body=(f=>function(){return f.apply(this,arguments)+`<p><b>Gold in the vault.</b> With a Central Bank, gold bars from the Treasury can be put into its vault at the Foreign Exchange Bureau. Every ${FXV_PER} bars add a point of monetary credibility, up to ${FXV_TOP} with ${FXV_MAX} bars; take them out again whenever you need the gold.</p>
<p><b>Tourists and migrants.</b> A currency below a strength of 50 is cheap for visitors: tourists spend goods into your stockpile, more the weaker it is and the higher your Tourism. One above 50 draws migrants for its wages.</p>`;})(H.body);}

/* the browser tests' window */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.FXV=()=>({FXV_PER,FXV_TOP,FXV_MAX,FXT_GOODS,FXT_ARR,FXT_PULL,cuVaultBank,cuVaultBars,cuVaultPts,fxTravel,fxTouristGoods,fxArrivals,fxMigPull,fxvWhy,FXV_LOSS,CU,myId,stockRates:n=>stockRates(n),rbdParts:(n,r)=>rbdParts(n,r)});}catch(e){}
/* end of the Bureau at work: gold in the vault, tourists and migrants */

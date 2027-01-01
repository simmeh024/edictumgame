/* ── the nation page, the Statistics page and the Census ── */
/* a note that turns over (cu-flip): the front, and the back, drawn the first time it is turned. key says whose
   note it is ('me', 'prev' for the designer's draft, or a nation's id) and keeps it turned through redraws */
function cuFlipHTML(n,c,cls,key){
  const on=!!(CU.ui.flip&&CU.ui.flip[key]);
  return `<div class="cu-flip${on?' on':''}"><div class="cu-flip-in"><div class="cu-face"${on?' aria-hidden="true"':''}>${cuNoteSVG(n,c,{cls})}</div><div class="cu-face cu-back" data-cls="${esc(cls)}"${on?'':' aria-hidden="true"'}>${on?cuNoteBackSVG(n,c,{cls}):''}</div></div><button type="button" class="linkish small cu-turn" data-act="cu-flip" data-k="${esc(key)}" aria-pressed="${on}">${on?'Show the front':'Turn the note over'}</button></div>`;
}
/* the leaders' hall of the museum: the notes of every series, this one first, each with its leader (n.cuS) */
function cuPastHTML(x){
  const n=x&&x.n,past=n&&Array.isArray(n.cuS)?n.cuS:[],cms=n&&Array.isArray(n.cuC)?n.cuC:[];if(!n||n.npc||!past.length&&!cms.length)return '';
  if(!past.length)return `<section class="section"><h2 class="h2">Commemorative issues</h2><div class="cu-past">${cstCommFigs(n)}</div></section>`;
  const c=cuOf(n),yr=t=>t>0?new Date(t).getUTCFullYear():'',fig=(o,cap)=>{const pc=o.c?cuOf(Object.assign({},n,{cur:o.c})):c,oo=Object.assign({lite:1,cls:'cu-note-sm'},o);delete oo.c;return `<figure class="cu-past-f">${cuNoteSVG(n,pc,oo)}<figcaption>${cap}</figcaption></figure>`;};
  const now=fig({},`<b>Series ${roman(past.length+1)}</b>, in circulation since ${yr(Math.max(typeof n.lt==='number'?n.lt:n.founded||0,+n.cuI||0))}: ${esc(n.leader+(n.ruler?' '+n.ruler:''))}`);
  return `<section class="section"><h2 class="h2">Banknotes of every series</h2><p class="hint">Each new leader gives the ${esc(c.nm)} a new series of notes. The old ones are kept here.</p><div class="cu-past">${now}${cstCommFigs(n)}${past.map((p,i)=>({p,i})).reverse().map(({p,i})=>fig({who:p,series:i+1,c:p.c},`<b>Series ${roman(i+1)}</b>, ${yr(p.a)}–${yr(p.b)}: ${esc([p.l,p.r].filter(Boolean).join(' ')||'a leader whose name is not on record')}`)).join('')}</div></section>`;
}
/* the currency up close: both faces of the note, the coin's two sides and the whole coin set, in a dialog */
function cuViewHTML(n,c){
  const K=c.coin||{},N=c.note||{},met=CU_METALS[K.met],tile=(svg,cap)=>`<figure class="cuv-f">${svg}<figcaption>${cap}</figcaption></figure>`;
  let coins='';try{coins=CU_COINS.map((v,i)=>{const cc=Object.assign({},c,{coin:Object.assign({},K,{den:v})});return `<span class="cuv-cs" style="width:${K.st===1?Math.round(66*cuCoinScale(K,v)):44+i*9}px">${cuCoinSVG(n,cc,{mini:1})}<i>${v}</i></span>`;}).join('');}catch(e){}
  const rows=[['Name',`The ${esc(c.nm)} (${esc(c.cd)})`],['Symbol',esc(c.sy||'')+cuSgnBeside(c)],['Subunit',c.sn===1?'None':`${c.sn} ${esc(plural(c.su))}`],
    ['Note engraving',esc(CU_PATS[N.pat]||'')],['Portrait',esc(CU_POR[N.por]||'')],c.mo?['Motto',`“${esc(c.mo)}”`]:null,
    ['Coin metal',esc(met?met[0]:'')],['Coin shape',esc(CU_SHAPES[K.shape]||'')]].filter(r=>r&&r[1]);
  return `<div class="dwb-in cuv-in"><p class="eyebrow">National currency · ${esc(n.name)}</p><h2 id="cuv-h" tabindex="-1">The ${esc(c.nm)} <span class="cu-code">${esc(c.cd)}</span></h2>
  <h3 class="cuv-h3">Banknote</h3><div class="cuv-notes${N.or==='v'?' cuv-v':''}">${tile(cuNoteSVG(n,c,{cls:'cuv-note'}),'Front')}${tile(cuNoteBackSVG(n,c,{cls:'cuv-note'}),'Back')}</div>
  <h3 class="cuv-h3">Coin</h3><div class="cuv-coins">${tile(cuCoinSVG(n,c,{cls:'cuv-coin'}),'Face')}${tile(cuCoinBackSVG(n,c,{cls:'cuv-coin'}),'Reverse')}</div>
  ${coins?`<div class="cuv-set" aria-label="The coin set">${coins}</div>`:''}
  <dl class="cu-kv cuv-kv">${rows.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>
  <div class="cuv-foot"><button type="button" class="btn" data-cuv-close>Close</button></div></div>`;
}
function cuViewOpen(k){
  const nc=cuFlipNC(k);if(!nc)return;
  let d=document.getElementById('cu-view');if(d)d.remove();
  d=document.createElement('dialog');if(typeof d.showModal!=='function')return;
  d.id='cu-view';d.className='dwb cuv';d.setAttribute('aria-labelledby','cuv-h');
  try{d.innerHTML=cuViewHTML(nc[0],nc[1]);}catch(e){return;}
  document.body.appendChild(d);d.addEventListener('close',()=>d.remove(),{once:true});
  d.addEventListener('click',ev=>{if(ev.target===d||ev.target.closest('[data-cuv-close]'))d.close();});
  d.showModal();try{d.querySelector('#cuv-h').focus({preventScroll:true});}catch(e){}
}
function cuFlipNC(k){if(k==='prev')return S.nation&&CU.d?cuDraftCur(S.nation,CU.d):null;const x=k==='me'?{n:S.nation}:findNation(k);return x&&x.n?[x.n,cuOf(x.n)]:null;}
function cuSection(x,mine){
  const n=x&&x.n;if(!n)return '';cuLoad();
  const id=x.me?myId():x.id,c=cuOf(n),e=cuE(id),mc=cuMine(),m0=cuE(myId());
  let rt='',vsTop='';
  if(e&&!x.me&&m0&&mc)rt=`1 ${esc(c.cd)} = ${esc(cuFig(cuRate(e.v,m0.v),mc.nf))} ${esc(mc.cd)}`;
  else if(e&&x.me){const t=cuList().filter(r=>r.e&&!r.x.me).sort((a,b)=>a.e.r-b.e.r)[0];if(t){rt=`1 ${esc(c.cd)} = ${esc(cuFig(cuRate(e.v,t.e.v),c.nf))} ${esc(t.c.cd)}`;vsTop=` <span class="hint">against the ${esc(t.c.nm)}, ${pgAvailable(S.nation,'finance')?'the region’s most trusted':'another regional currency'}</span>`;}}
  return `<section class="${mine?'section ':''}cu-nsec${mine?'':' cu-nsec-v'}"><div class="cu-nsec-in"><div class="cu-nsec-art">${cuFlipHTML(n,c,'cu-note-sm',x.me?'me':x.id)}<button type="button" class="linkish small cu-view" data-act="cu-view" data-k="${esc(x.me?'me':x.id)}">See notes and coins up close</button></div>
  <div><p class="eyebrow">National currency</p><p class="cu-nsec-nm">The ${esc(c.nm)} <span class="cu-code">${esc(c.cd)}</span></p>
  <dl class="cu-kv">${rt?`<dt>Exchange rate</dt><dd>${rt}${vsTop}</dd>`:''}${pgAvailable(S.nation,'finance')?(e?`<dt>Currency prestige</dt><dd>${cuBadge(e.p)} <span class="hint">${esc(cuOrd(e.r))} in ${esc(REG.name)}</span></dd>`:`<dt>Currency prestige</dt><dd class="hint">Rated from the Bureau’s next publication</dd>`):''}
  <dt>Subunit</dt><dd>1 ${esc(c.nm)} = ${c.sn===1?'no smaller coin':c.sn+' '+esc(plural(c.su))}</dd></dl>
  <button class="btn ghost" data-act="cu-open" data-id="${esc(x.me?'':x.id)}">Foreign Exchange Bureau</button></div></div></section>`;
}
/* the Statistics page's economy rows */
function cuStatRows(A){
  const x=A.x,id=x.me?myId():x.id,c=cuOf(A.n),e=cuE(id);cuLoad();
  const rows=[['Currency',`${esc(c.nm)} (${esc(c.cd)}), ${esc(c.sy)}${cuSgnBeside(c)}`]];
  if(!e)return rows.concat([['Exchange rate','Published daily by the Foreign Exchange Bureau']]);
  return rows.concat([['Exchange rate',`1 ${esc(c.cd)} = ${esc(cuFig(e.v,c.nf))} ${esc(cuUnit())}s`],['Currency prestige',`${Math.round(e.p)} out of 100, ${esc(CU_TIERS[cuTier(e.p)])}`],['Currency stability',e.sd==null?'Measured after a week of rates':`${fmt1(e.sd)}% typical daily swing`],['Currency over 30 days',e.d30==null?'Not 30 days old yet':cuPct(e.d30)]]);
}
/* the Census: the Bureau's indicators beside the established scales, not among them */
function cuCensus(me){
  if(!me)return '';cuLoad();const e=cuE(myId()),c=cuOf(me.n);if(!e)return '';
  const g=cuG(e),f=cuF(e),n=Object.keys(CU.pub.n).length;
  const row=(l,v,hint)=>`<li><span class="cu-ci-l">${l}</span><span class="cu-ci-v">${v}</span>${hint?`<span class="hint">${hint}</span>`:''}</li>`;
  return `<section class="section cu-census"><div class="rel-h"><div><p class="eyebrow">Calculated by the Foreign Exchange Bureau</p><h2 class="h2">Currency indicators</h2></div><button class="btn ghost" data-act="go" data-v="exchange">Open the Bureau</button></div>
  <p class="hint cu-sub">Worked out daily from the scales above; they are not census scales themselves.</p>
  <ul class="cu-ci">${row('Currency Prestige Rating',cuBadge(e.p),esc(CU_TIER_MEAN[cuTier(e.p)]))}${row('Regional prestige ranking',esc(cuOrd(e.r))+' of '+n,'')}
  ${row('Currency stability',e.sd==null?'—':fmt1(e.sd)+'% a day','typical daily swing; lower is steadier')}${row('Appreciation, 30 days',`<span class="${cuCls(e.d30)}">${cuPct(e.d30)}</span>`,'against the '+esc(cuUnit()))}
  ${row('Economic confidence',Math.round(f.stab)+' / 100','approval, the rule of law, safety and stable prices')}${row('Monetary credibility',Math.round(g.mon)+' / 100','inflation, debt, credit rating, central bank')}</ul></section>`;
}

/* ── national history: renames, and the Bureau's milestones for this nation ── */
/* A milestone the Bureau recorded for the player's own currency goes into the nation's log once (n.cuEv keeps
   the last day merged), so it stays in the nation's history and the region's happenings. */
function cuMilestones(){
  const n=S.nation,e=cuE(myId());if(!n||!e||!Array.isArray(e.ev)||S.mode==='readonly')return;
  const last=+n.cuEv||0,fresh=e.ev.filter(v=>Array.isArray(v)&&v[0]>last&&v[0]*DAY>=(n.founded||0)-DAY);
  if(!fresh.length)return;
  const m=clone(n),nm=cuOf(n).nm;
  for(const [d,code,arg] of fresh)m.log.unshift({t:d*DAY+3600e3,k:'fxm',a:String(code),b:String(arg),fx:nm});
  m.log.sort((a,b)=>b.t-a.t);m.log=m.log.slice(0,60);m.cuEv=Math.max(...fresh.map(v=>v[0]));commit(m);
}

/* ── the Customise page: the Currency section ── */
function cuDraft(n){const c=cuOf(n);return {unit:n.currency||'',nm:c.nm,pl:c.pl,cd:c.cd,sy:c.sy,su:c.su,sn:c.sn,sp:c.sp,nf:c.nf,mo:c.mo,note:clone(c.note),coin:clone(c.coin)};}
function cuDraftCur(n,d){
  /* the draft as a currency, for the preview: what would be saved, with the suggestions for anything left blank */
  const t=Object.assign({},n,{currency:cuStr(d.unit,30)||n.currency}),dd=cuDefault(t);
  const c=cuClean({nm:d.nm,pl:d.pl,cd:d.cd,sy:d.sy,su:d.su,sn:d.sn,sp:d.sp,nf:d.nf,mo:d.mo,note:d.note,coin:d.coin})||{};
  const o=Object.assign({},dd,c,{note:Object.assign({},dd.note,c.note),coin:Object.assign({},dd.coin,c.coin)});if(!o.pl)o.pl=o.nm.replace(/(\S+)$/,w=>plural(w));return [t,o];
}
/* the Shop's designs in a drafted currency that the player's nation does not hold: tried on, never saved */
const CU_TRY_F=[['note','bkp','pat'],['note','pat','pat'],['note','strip','strip'],['note','por','por'],['coin','met','met'],['coin','ring','met'],['coin','core','met'],['coin','shape','shape'],['coin','emb','emb'],['coin','lm','met'],['coin','hm','met']];
function cuTried(c){const mine=czMine();return CU_TRY_F.map(([g,f,k])=>CU_LOCK[k][c[g][f]]).filter(u=>u&&shopIs(u)&&!mine.has(u));}
function cuTryNote(c){
  const t=cuTried(c);if(!t.length)return '';const p=UNLOCKS[t[0]].src,on=shopSells(p)||shopOwns(p);
  return `<p class="cu-try-note"><b>Trying on</b> ${esc(list(t.map(achUnlockWords)))}, from ${esc(SHOP_FROM[p]||'the Shop')}. Only you see it, and saving leaves it out.${on?` <button type="button" class="linkish small" data-act="cu-shop" data-p="${esc(p)}">See it in the Shop</button>`:''}</p>`;
}
function cuPrevHTML(n,d){
  const [t,c]=cuDraftCur(n,d),den=c.note.den;
  /* the whole series, smallest to largest, each in its own colour: pick one to design it */
  const fan=`<div class="cu-fan" role="group" aria-label="The series: choose a note to see and design">${CU_DENOMS.map((v,i)=>`<button type="button" class="cu-fan-b${v===den?' on':''}" data-act="cu-set" data-f="note.den" data-v="${v}" aria-pressed="${v===den}" style="--s:${cuDenScale(v,c.note.ds).toFixed(3)};--r:${((i-4.5)*1.4).toFixed(1)}deg">${cuNoteSVG(t,c,{den:v,mini:1,cls:'cu-note-xs',label:`The ${v.toLocaleString('en-US')} note`})}</button>`).join('')}</div>`;
  const fv=n.cuF?`<p class="hint cu-fv">The 50 shows ${esc(['the leader’s profile','Dr Marta Kovač, inventor of the non-drip teapot',`the ${n.animal||'national animal'}`,'the commentator famous for one shout in 1994'][n.cuF.o]||'')}, as the Face Value edict decided.</p>`:'';
  const lg=cuHex(c.note.c1)&&cuLegible(c.note.c1).moved?`<p class="hint cu-fv">The main colour prints a little ${cuLegible(c.note.c1).dark?'darker':'lighter'} so the value stays easy to read on a phone.</p>`:'';
  return `<figure class="cu-prev-f">${cuFlipHTML(t,c,'cu-note-lg','prev')}${fan}${fv}${lg}${cuTryNote(c)}<div class="cu-prev-row">${cuCoinSVG(t,c,{cls:'cu-coin-lg'})}<figcaption>
    <p class="cu-prev-nm">The ${esc(c.nm)} <span class="cu-code">${esc(c.cd)}</span></p>
    <p>${cuAmtH(1234567.89,c)} · ${cuAmtH(0.5,c)}</p><p class="hint">1 ${esc(c.nm)} = ${c.sn===1?'no smaller unit':c.sn+' '+esc(plural(c.su))}. Plural: ${esc(c.pl)}.</p></figcaption></div></figure>`;
}
function cuCzBody(n){
  if(!CU.d)CU.d=cuDraft(n);if(CZ.sec!=='c')return '';const d=CU.d,[,c]=cuDraftCur(n,d),N=d.note,K=d.coin;
  const f=(k,l,max,ph,hint)=>`<div class="field"><label for="cu-f-${k}">${l}</label><input class="input" id="cu-f-${k}" data-cu="${k}" value="${esc(d[k]==null?'':String(d[k]))}" maxlength="${max}" placeholder="${esc(ph)}" autocomplete="off"${hint?` aria-describedby="cu-f-${k}-h"`:''}>${hint?`<span class="hint" id="cu-f-${k}-h">${hint}</span>`:''}</div>`;
  const seg=(lab,id,opts,cur,grp,key)=>czSeg(lab,id,opts.map(([v,l])=>[String(v),l]),String(cur),'cu-set',grp+'.'+key);
  /* the same, with the designs still to be earned shown locked, and how to earn them */
  const mine=czMine(),lseg=(lab,id,opts,cur,grp,key,lk)=>`<div class="cz-drow"><span class="cz-dl" id="${id}">${lab}</span><div class="seg cz-seg" role="group" aria-labelledby="${id}">${opts.map(([v,l])=>{
    const u=CU_LOCK[lk][v],on=String(cur)===String(v);
    return !u||mine.has(u)?`<button type="button" id="${id}-${v}" class="seg-b${on?' on':''}" data-act="cu-set" data-f="${grp}.${key}" data-v="${v}" aria-pressed="${on}">${esc(l)}</button>`
      /* a design sold in the Shop can be tried on: the preview shows it, and saving leaves it out */
      :shopIs(u)?`<button type="button" id="${id}-${v}" class="seg-b cu-lk cu-try${on?' on':''}" data-act="cu-set" data-f="${grp}.${key}" data-v="${v}" aria-pressed="${on}" title="${esc(l+': try it on. '+unlockHow(u))}">${CZ_LOCK}${esc(l)}</button>`
      :`<button type="button" id="${id}-${v}" class="seg-b cu-lk" data-act="cu-locked" data-u="${u}" aria-disabled="true" title="${esc(l+': '+unlockHow(u))}">${CZ_LOCK}${esc(l)}</button>`;}).join('')}</div></div>`;
  const flagC=(n.flag&&n.flag.c||[]).map(cuHex).filter(Boolean),sw=[...new Set(flagC.concat(Object.values(CZ_TINCT).map(t=>t[1].toUpperCase())).concat(['#1D6A5C','#6A3DB3','#7A2E2E','#2D3E6B']))].slice(0,12).concat(Object.keys(CU_SWATCH).filter(h=>!flagC.includes(h)));
  const col=(k,l)=>`<div class="cz-drow"><span class="cz-dl" id="cu-l-${k}">${l}</span><div class="cu-sws" role="group" aria-labelledby="cu-l-${k}">${sw.map(h=>`<button type="button" class="cu-sw${N[k]===h?' on':''}" style="background:${h}" data-act="cu-set" data-f="note.${k}" data-v="${h}" aria-pressed="${N[k]===h}" aria-label="${esc(h)}${flagC.includes(h)?', from your flag':''}"></button>`).join('')}<label class="cu-sw-c"><span class="cz-sr">Another colour</span><input type="color" value="${esc((N[k]||'#1D6A5C').toLowerCase())}" data-cu="note.${k}"></label></div></div>`;
  return `<div class="cu-st-open cz-st-top"><button type="button" class="btn" data-cst="open">Design the banknotes in the Note Studio</button><button type="button" class="btn" data-cst="open" data-v="coin">Design the coins</button><span class="hint">Notes and coins are designed in the Studio: every part on one screen, the whole series, effects and security features.</span></div>
  <div class="cu-cz">
  <div class="cu-cz-prev" id="cu-prev" aria-live="polite">${cuPrevHTML(n,d)}</div>
  <form id="cu-form" novalidate>
    <p class="cu-quick hint">A currency is ready the moment a nation is founded: the suggestion below is yours already. Name it here; design its notes and coins in the Note Studio. Save keeps both. Names and designs never change what the currency is worth or how far it is trusted.</p>
    <h3 class="sub-h">Name and code</h3>
    <div class="fields">${f('unit','Everyday name (singular)',30,'crown','The word edicts and statistics use: “a hundred crowns”.')}${f('nm','Official name',30,c.nm,'Leave empty for the suggestion.')}${f('pl','Plural',34,c.pl,'')}${f('cd','Code, 3 to 5 letters',5,c.cd,'Shown in rates: 1 '+esc(c.cd)+' = …')}${f('sy','Symbol',3,c.sy,'Up to three characters.')}${f('mo','Motto printed on the currency',48,n.motto||'In Paperwork We Trust','')}</div>
    <h3 class="sub-h">Writing amounts</h3>
    <div class="fields">${f('su','Subunit',16,'cent','')}<div class="field"><label for="cu-f-sn">Subunits in one unit</label><select class="input" id="cu-f-sn" data-cu="sn">${CU_SNS.map(v=>`<option value="${v}"${+d.sn===v?' selected':''}>${v===1?'None':v}</option>`).join('')}</select></div></div>
    ${seg('Symbol goes','cu-l-sp',[['b','Before: '+c.sy+'10'],['a','After: 10 '+c.sy]],d.sp,'cu','sp')}
    ${seg('Separators','cu-l-nf',Object.keys(CU_NF).map(k=>[k,`<span data-no-tr>${CU_NF[k][2]}</span>`]),d.nf,'cu','nf')}
    <div class="row cu-bar"><button class="btn" type="submit">Save the currency</button><button type="button" class="btn ghost" data-act="cu-reset">Back to the suggestion</button><span class="hint" id="cu-msg"></span></div>
  </form></div>`;
}
/* the code as typed: empty takes the suggestion; anything else must be three to five letters (the draft drops a bad one,
   so the check is made here, before it is lost) */
const cuCodeBad=v=>{const t=typeof v==='string'?v.trim():'';return !!t&&!/^[A-Za-z]{3,5}$/.test(t);};
function cuSave(opt){
  const n=S.nation,d=CU.d;if(!n||!d)return false;
  if(cuCodeBad(d.cd)){toast(`“${String(d.cd).trim()}” cannot be a currency code: a code is three to five letters, A to Z. Leave it empty for the suggestion.`);const i=document.getElementById('cu-f-cd');if(i)i.focus();return false;}
  const unit=cuStr(d.unit,30)||n.currency||'crown',[t,c]=cuDraftCur(n,Object.assign({},d,{unit})),dd=cuDefault(t),out={};
  /* a design tried on from the Shop stays behind: the currency keeps what it had there */
  const tried=cuTried(c),was=cuOf(n);for(const [g,f,k] of CU_TRY_F)if(tried.includes(CU_LOCK[k][c[g][f]]))c[g][f]=was[g][f];
  for(const k of ['nm','pl','cd','sy','su','sn','sp','nf','mo']){const v=c[k];if(k==='pl'?v!==dd.nm.replace(/(\S+)$/,w=>plural(w))&&v:v!==dd[k])out[k]=v;}
  for(const g of ['note','coin']){const o={};for(const k of Object.keys(c[g]))if(c[g][k]!==dd[g][k])o[k]=c[g][k];if(Object.keys(o).length)out[g]=o;}
  const before=cuOf(n),m=clone(n),now=Date.now();m.currency=unit;const cl=cuClean(out);if(cl)m.cur=cl;else delete m.cur;
  const after=cuOf(m);
  if(after.nm!==before.nm||m.currency!==n.currency){m.log.unshift({t:now,k:'cur',a:before.nm,b:after.nm});m.log=m.log.slice(0,60);}
  /* the Note Studio's Issue new series: the notes in use until now go to the museum as a past series */
  const iss=!!(opt&&opt.issue);if(iss){const was=cuClean(n.cur);m.cuS=(Array.isArray(n.cuS)?n.cuS:[]).concat(Object.assign({r:n.ruler||'',l:n.leader||'',a:Math.max(typeof n.lt==='number'?n.lt:n.founded||0,+n.cuI||0),b:now},was?{c:was}:{})).slice(-12);m.cuI=now;}
  commit(m);CU.d=null;if(S.settings&&!settingsDirty())S.settings=null;render();toast(iss?`Series ${roman(m.cuS.length+1)} of the ${after.nm} is issued. The notes it replaces are in the museum.`:`The ${after.nm} is the currency of ${n.name}.`+(tried.length?` Left out until you have ${SHOP_FROM[UNLOCKS[tried[0]].src]||'it'}: ${list(tried.map(achUnlockWords))}.`:''));return true;
}
function cuPreset(k){const P=CU_FLAV[k],d=CU.d;if(!P||!d)return;d.note=d.note||{};for(const f of ['c1','c2','pat','lay'])d.note[f]=P[f];d.note.era=S.nation&&cuEraOpen(S.nation,P.era)?P.era:'classic';}
function cuSetDraft(path,v){
  const d=CU.d;if(!d)return;const [g,k]=path.split('.');
  const num=['sn','den','strip','yr'].includes(k);
  /* another note of the series: its colours come with it, so each value keeps the colour the series gives it */
  if(g==='note'&&k==='den'&&d.note&&CU_DENOMS.includes(+v)&&CU_DENOMS.includes(+d.note.den)&&+v!==+d.note.den)for(const ck of ['c1','c2'])if(cuHex(d.note[ck]))d.note[ck]=cuDenInk(d.note[ck],+v,+d.note.den);
  if(g==='cu')d[k]=v;else if(k){d[g]=d[g]||{};d[g][k]=num?+v:v;}else d[g]=num?+v:v;
}
function cuPrevPaint(){const p=document.getElementById('cu-prev');if(p&&S.nation&&CU.d)p.innerHTML=cuPrevHTML(S.nation,CU.d);}
/* ── the Note Studio: the banknote designer on one screen, over the Customise page ──
   Layers on the left with an inspector, the note in the middle (front and back, guides, proof, zoom), the
   style tabs on the right and the whole series along the bottom. It edits the same draft (CU.d) the
   designer does; Save writes it the same way (cuSave). */
const CU_VERS=6,CU_COMMS=8;
/* the parts a designer moves: where each sits on an unflipped front (x, y, w, h), and its layer */
const CU_PARTS={v:{l:'Vignette',ly:'vignette',b:[211,31,80,87]},f:{l:'Flag',ly:'vignette',b:[20,46,52,34]},e:{l:'Emblem',ly:'emblem',b:[139,58,40,40]},t:{l:'Value',ly:'text',b:[255,130,54,18]}};
const CU_SAFE=[12,12,308,148];
const CU_SEE={flat:'Flat',wallet:'In a wallet',hand:'In a hand',worn:'Worn',phone:'Phone size',uv:'Under UV light',light:'Against the light'};
const CST={lockc:{},cev:'',mode:'note',ctab:'metal',on:false,z:1,px:0,py:0,sel:'v',hist:[],fut:[],tab:'style',see:'flat',split:true,guides:true,proof:true,lock:{},cmp:-1,one:false,snap:null,drag:null,el:null,opener:null};
function cstN(){return S.nation;}
function cstCur(){return cuDraftCur(S.nation,CU.d);}
/* a part's box on the note as drawn now: its place, mirrored when the flag is on the right, moved and scaled */
function cstGeo(N){const V=N.or==='v';return {V,W:V?160:320,H:V?320:160,safe:V?[12,12,148,308]:CU_SAFE,mx:V?80:160,my:V?160:80};}
function cstBox(k,N){const V=N.or==='v',[x,y,w,h]=V?CU_PARTS_V[k]:CU_PARTS[k].b,fx=V?(k==='f'&&N.fl==='r'?160-x-w:x):N.fl==='r'?320-x-w:x,q=N.pos&&N.pos[k]||[0,0,1],cx=fx+w/2+q[0],cy=y+h/2+q[1];return {cx,cy,w:w*q[2],h:h*q[2],x:cx-w*q[2]/2,y:cy-h*q[2]/2,q,c0:[fx+w/2,y+h/2]};}
function cstHas(k,N){return k==='f'?N.fl!=='n'&&N.lay!=='minimal':true;}
/* one change: what it was before goes on the history, with its name (a run of the same change in a moment is one) */
function cstDo(label,f){
  const now=Date.now(),last=CST.hist[CST.hist.length-1],snap=JSON.stringify(CU.d);
  if(!(last&&last.l===label&&now-last.t<900))CST.hist.push({l:label,d:snap,t:now});else last.t=now;
  if(CST.hist.length>80)CST.hist.shift();CST.fut=[];f();
}
function cstUndo(){const h=CST.hist.pop();if(!h)return;CST.fut.push({l:h.l,d:JSON.stringify(CU.d)});CU.d=JSON.parse(h.d);cstPaint();}
function cstRedo(){const h=CST.fut.pop();if(!h)return;CST.hist.push({l:h.l,d:JSON.stringify(CU.d),t:0});CU.d=JSON.parse(h.d);cstPaint();}
function cstJump(i){while(CST.hist.length>i)cstUndo();}
function cstSet(path,v,label){cstDo(label,()=>cuSetDraft(path,v));cstPaint();}
function cstNote(){CU.d.note=CU.d.note||{};return CU.d.note;}
function cstOpen(mode){
  const n=cstN();if(!n)return;if(!CU.d)CU.d=cuDraft(n);
  Object.assign(CST,{on:true,mode:mode==='coin'?'coin':'note',hist:[],fut:[],z:1,px:0,py:0,cmp:-1,opener:document.activeElement});
  let el=document.getElementById('cu-st');if(!el){el=document.createElement('div');el.id='cu-st';el.className='cst';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Note Studio');document.body.appendChild(el);}
  CST.el=el;el.hidden=false;document.documentElement.classList.add('cst-on');cstPaint();
  requestAnimationFrame(()=>{const b=document.getElementById('cst-close');if(b)b.focus({preventScroll:true});});
}
function cstClose(){
  CST.on=false;const el=document.getElementById('cu-st');if(el){el.hidden=true;el.innerHTML='';}
  document.documentElement.classList.remove('cst-on');render();
  const o=CST.opener;if(o&&o.isConnected)o.focus({preventScroll:true});
}
/* ── the parts of the screen ── */
function cstBar(n,c){
  const b=(k,l,on,t)=>`<button type="button" class="cst-b${on?' on':''}" data-cst="${k}"${on!=null?` aria-pressed="${!!on}"`:''}${t?` title="${esc(t)}"`:''}>${l}</button>`;
  const V=Array.isArray(n.cuV)?n.cuV:[];
  const rem=cstRemixList();
  return `<div class="cst-bar">
  <h2 class="cst-h">Note Studio</h2>
  <div class="cst-g" role="group" aria-label="Design">${b('mode','Banknote',CST.mode==='note').replace('data-cst="mode"','data-cst="mode" data-v="note"')}${b('mode','Coin',CST.mode==='coin').replace('data-cst="mode"','data-cst="mode" data-v="coin"')}</div>
  <div class="cst-g">${b('undo','↶ Undo',null,'Undo (Ctrl+Z)').replace('<button',CST.hist.length?'<button':'<button disabled')}${b('redo','↷ Redo',null,'Redo (Ctrl+Y)').replace('<button',CST.fut.length?'<button':'<button disabled')}</div>
  <div class="cst-g" role="group" aria-label="Zoom">${b('zout','−',null,'Zoom out')}${b('z1',Math.round(CST.z*100)+'%',null,'Back to 100%')}${b('zin','+',null,'Zoom in')}</div>
  ${CST.mode==='coin'?'':`<div class="cst-g">${b('split','Front + back',CST.split)}${b('guides','Guides',CST.guides)}${b('proof','Proof',CST.proof)}</div>`}
  <label class="cst-g cst-sel"><span>See it</span><select data-cst-sel="see">${Object.entries(CU_SEE).map(([k,l])=>`<option value="${k}"${CST.see===k?' selected':''}>${l}</option>`).join('')}</select></label>
  <span class="cst-sp"></span>
  <div class="cst-g"><label class="cst-sel"><span class="u-sr">Versions</span><select data-cst-sel="ver"><option value="">Versions${V.length?` (${V.length})`:''}…</option>${V.map((v,i)=>`<option value="load:${i}">Open “${esc(v.nm)}”</option>`).join('')}${V.map((v,i)=>`<option value="cmp:${i}">${CST.cmp===i?'Stop comparing':'Compare with'} “${esc(v.nm)}”</option>`).join('')}<option value="save">Save this as a version</option>${V.length?V.map((v,i)=>`<option value="del:${i}">Delete “${esc(v.nm)}”</option>`).join(''):''}</select></label>
  <label class="cst-sel"><span class="u-sr">Remix</span><select data-cst-sel="remix"${rem.length?'':' disabled'}><option value="">${rem.length?'Remix a neighbour’s note…':'No notes to remix yet'}</option>${rem.map(x=>`<option value="${esc(x.id)}">${esc(x.n.name)}: the ${esc(cuOf(x.n).nm)}</option>`).join('')}</select></label></div>
  <div class="cst-g">${b('svg','Export SVG',null,'The front and back as a specimen, to keep')}${b('png','PNG',null,'The front as a picture')}</div>
  <div class="cst-g"><button type="button" class="cst-b" data-cst="issue" title="Save, and send the notes in use now to the museum as a past series">Issue new series</button><button type="button" class="cst-b cst-pri" data-cst="save">Save</button><button type="button" class="cst-b" id="cst-close" data-cst="close" aria-label="Close the Note Studio">✕</button></div>
</div>`;
}
function cstLeft(n,c){
  const N=c.note,lop=N.lop||{},P=CU_PARTS[CST.sel],bx=cstBox(CST.sel,N);
  const rows=CU_LAYERS.slice().reverse().map(k=>{const op=lop[k]!=null?lop[k]:1,on=op>0,lk=!!CST.lock[k],sel=P&&P.ly===k;
    return `<div class="cst-lay${sel?' sel':''}"><button type="button" class="cst-ic" data-cst="eye" data-k="${k}" aria-pressed="${on}" aria-label="${on?'Hide':'Show'} the ${k} layer">${on?'◉':'○'}</button><button type="button" class="cst-lnm" data-cst="laysel" data-k="${k}">${k[0].toUpperCase()+k.slice(1)}</button><input type="range" min="0" max="100" value="${Math.round(op*100)}" data-cst-in="lop" data-k="${k}" aria-label="Opacity of the ${k} layer"><select class="cst-fx" data-cst-fx="${k}" aria-label="Effect on the ${k} layer"><option value="">–</option>${Object.entries(CU_FXS).map(([v,l])=>`<option value="${v}"${(N.fx||{})[k]===v?' selected':''}>${l}</option>`).join('')}</select><button type="button" class="cst-ic" data-cst="lock" data-k="${k}" aria-pressed="${lk}" aria-label="${lk?'Unlock':'Lock'} the ${k} layer" title="${lk?'Locked: its parts cannot be moved':'Lock'}">${lk?'🔒':'🔓'}</button></div>`;}).join('');
  const q=bx.q,f=(id,l,v,step,min,max)=>`<label for="cst-i-${id}">${l}</label><input type="number" id="cst-i-${id}" data-cst-in="pos" data-k="${id}" value="${v}" step="${step}" min="${min}" max="${max}">`;
  return `<div class="cst-ph">Layers</div><div class="cst-lays">${rows}</div>
  <div class="cst-ph">Inspector</div>
  <div class="cst-insp"><div class="cst-parts" role="group" aria-label="Part">${Object.entries(CU_PARTS).filter(([k])=>cstHas(k,N)).map(([k,p])=>`<button type="button" class="cst-b${CST.sel===k?' on':''}" data-cst="pick" data-k="${k}" aria-pressed="${CST.sel===k}">${p.l}</button>`).join('')}</div>
  <div class="cst-grid">${f('x','Across',q[0],1,-80,80)}${f('y','Down',q[1],1,-50,50)}${f('s','Size %',Math.round(q[2]*100),5,50,180)}
  <span>Layer</span><span>${esc(P.ly)}${CST.lock[P.ly]?' · locked':''}</span><span>Centre</span><span class="cst-mono">${Math.round(bx.cx)}, ${Math.round(bx.cy)}</span></div>
  <p class="hint">Drag a part on the note, or nudge it with the arrow keys (Shift for 5). The corner handles resize it.</p>
  <button type="button" class="cst-b" data-cst="pos0">Put the ${esc(P.l.toLowerCase())} back</button></div>`;
}
function cstOverlay(N){
  const G=cstGeo(N),S0=G.safe,g=CST.guides,sn=CST.snap||{};let o='';
  if(g)o+=`<rect x="${S0[0]}" y="${S0[1]}" width="${S0[2]-S0[0]}" height="${S0[3]-S0[1]}" class="cst-safe"/><path d="M${G.mx} 0V${G.H}M0 ${G.my}H${G.W}" class="cst-mid"/>`;
  const bad=CST.proof?cstProof().filter(p=>p.k).map(p=>p.k):[];
  for(const k of Object.keys(CU_PARTS)){if(!cstHas(k,N))continue;const b=cstBox(k,N),lk=CST.lock[CU_PARTS[k].ly];
    o+=`<rect x="${cuR2(b.x)}" y="${cuR2(b.y)}" width="${cuR2(b.w)}" height="${cuR2(b.h)}" class="cst-hit${bad.includes(k)?' bad':''}${lk?' lk':''}" data-part="${k}"><title>${CU_PARTS[k].l}${lk?' (layer locked)':''}</title></rect>`;}
  if(cstHas(CST.sel,N)){const b=cstBox(CST.sel,N);o+=`<rect x="${cuR2(b.x)}" y="${cuR2(b.y)}" width="${cuR2(b.w)}" height="${cuR2(b.h)}" class="cst-selb"/>`+[[b.x,b.y],[b.x+b.w,b.y],[b.x,b.y+b.h],[b.x+b.w,b.y+b.h]].map(([x,y],i)=>`<rect x="${cuR2(x-3)}" y="${cuR2(y-3)}" width="6" height="6" class="cst-hd" data-h="${i}"/>`).join('');}
  if(g){const L=cstMM(N),u=G.W/L[0];let d='';for(let mm=0;mm<=L[0];mm+=5)d+=`M${cuR2(mm*u)} 0v${mm%10?1.6:3.2}`;for(let mm=0;mm<=L[1];mm+=5)d+=`M0 ${cuR2(mm*u)}h${mm%10?1.6:3.2}`;o+=`<path d="${d}" class="cst-rule"/>`;}
  if(sn.x!=null)o+=`<path d="M${sn.x} 0V${G.H}" class="cst-snap"/>`;if(sn.y!=null)o+=`<path d="M0 ${sn.y}H${G.W}" class="cst-snap"/>`;
  return `<svg class="cst-ov" viewBox="0 0 ${G.W} ${G.H}" aria-hidden="true">${o}</svg>`;
}
function cstStage(n,t,c){
  const N=c.note,front=cuNoteSVG(t,c,{cls:'cst-note'}),back=CST.split?cuNoteBackSVG(t,c,{cls:'cst-note'}):'';
  const V=Array.isArray(n.cuV)?n.cuV:[],cv=CST.cmp>=0&&V[CST.cmp]?V[CST.cmp]:null;
  const cmp=cv?(()=>{const tt=Object.assign({},t,{cur:cv.c}),cc=cuOf(tt);cc.note.den=N.den;return `<figure class="cst-fig"><div class="cst-pap">${cuNoteSVG(tt,cc,{cls:'cst-note',den:N.den})}</div><figcaption>“${esc(cv.nm)}”, saved ${esc(fmtDate(cv.t))}</figcaption></figure>`;})():'';
  const proof=CST.proof?cstProof():[];
  const see=CST.see;
  const deco=see==='wallet'?'<div class="cst-wallet" aria-hidden="true"></div>':see==='hand'?'<div class="cst-thumb" aria-hidden="true"></div>':see==='worn'?'<div class="cst-worn" aria-hidden="true"></div>':'';
  const mini=CST.z>1?`<div class="cst-mini" aria-hidden="true">${cuNoteSVG(t,c,{mini:1,cls:'cst-mini-n'})}<span style="${cstMiniBox()}"></span></div>`:'';
  return `<div class="cst-cv" id="cst-cv" data-see="${see}"><div class="cst-notes" style="transform:translate(${CST.px}px,${CST.py}px) scale(${CST.z})">
    <figure class="cst-fig cst-front${N.or==='v'?' v':''}"><div class="cst-pap">${front}${see==='flat'||see==='phone'?cstOverlay(N):''}${deco}</div><figcaption>Front · printed ${cstMM(N).map(Math.round).join(' × ')} mm${N.rx?` · after the ${esc(N.rx)} note`:''}</figcaption></figure>
    ${back?`<figure class="cst-fig${N.or==='v'?' v':''}"><div class="cst-pap">${back}${deco}</div><figcaption>Back · the see-through ${esc(c.sy||'¤')} meets its other half against the light</figcaption></figure>`:''}${cmp}
  </div>
  ${proof.length?`<ul class="cst-proof" aria-label="Proof">${proof.map(p=>`<li class="${p.ok?'ok':'w'}">${p.ok?'✓':'!'} ${esc(p.t)}</li>`).join('')}</ul>`:''}${mini}</div>
  ${cstHistHTML()}`;
}
/* printed size in millimetres: 150 × 75 for the 100's place in the series, scaled by value (note.ds) */
function cstMM(N){const k=cuDenScale(N.den,N.ds),w=150*k,h=75*k;return N.or==='v'?[h,w]:[w,h];}
/* ── one look: the passport cover and its visa stamps take the note's type and frame ── */
function cstLook(){
  const n=S.nation,[,c]=cstCur(),N=c.note,era=cuEraOf(n,N.era),mine=czMine(),has=id=>UNLOCKS[id]&&(UNLOCKS[id].src==='free'||mine.has(id));
  const fn=({classic:['pfn-garamond','pfn-cinzel'],antique:['pfn-garamond','pfn-cinzel'],deco:['pfn-poster','pfn-cinzel'],polymer:['pfn-poster','pfn-plex'],future:['pfn-plex']}[era]||['pfn-cinzel']).find(has)||'pfn-cinzel';
  const orn=({ornate:'po-corners',minimal:'po-none'}[N.lay])||'po-rule',base=ppDesign(n),m=clone(n);
  m.pp=Object.assign({},n.pp||{},{c:Object.assign({},base.c,{fn,orn:has(orn)?orn:base.c.orn}),g:Object.assign({},base.g),s:Object.assign({},base.s,{fn})});
  commit(m);toast(`Your passport now uses ${UNLOCKS[fn].n} and the note’s frame. Change it any time on the Passport page.`);
}
/* ── commemorative issues: a note or a coin of today's design, overprinted for an event, kept in the museum ── */
function cstCommFigs(n){const L=Array.isArray(n.cuC)?n.cuC:[];return L.slice().reverse().map(e=>{const cc=cuOf(Object.assign({},n,{cur:e.c})),y=new Date(e.t).getUTCFullYear(),comm={ev:e.ev,y};
  if(e.k==='coin'){cc.coin.den=CU_COINS.includes(e.den)?e.den:cc.coin.den;return `<figure class="cu-past-f cst-cm">${cuCoinSVG(n,cc,{comm,cls:'cst-cm-c'})}<figcaption><b>${esc(e.ev)}</b>, a commemorative ${e.den} coin, ${y}</figcaption></figure>`;}
  return `<figure class="cu-past-f">${cuNoteSVG(n,cc,{lite:1,cls:'cu-note-sm',den:e.den,comm})}<figcaption><b>${esc(e.ev)}</b>, a commemorative ${e.den.toLocaleString('en-US')} note, ${y}</figcaption></figure>`;}).join('');}
function cstIssueTab(n,t,c){
  const last=(n.cuC||[]).slice(-1)[0],wait=last&&Date.now()-last.t<7*DAY,coin=CST.mode==='coin';
  return `<div class="cst-row"><span class="cst-lab">A new series</span><button type="button" class="cst-b cst-pri" data-cst="issue">Issue new series</button><span class="hint">Saves the design and sends the notes in use now to the museum, in their own design. Once a day.</span></div>
  <div class="cst-row"><label class="cst-lab" for="cst-t-cev">A commemorative issue for</label><input class="input" id="cst-t-cev" data-cst-txt="cev" maxlength="40" value="${esc(CST.cev||'')}" placeholder="${esc((n.founded?new Date(n.founded).getUTCFullYear()+' ':'')+'Founding of '+n.name)}"></div>
  <div class="cst-seg"><button type="button" class="cst-b cst-out" data-cst="comm" data-v="note"${wait?' disabled':''}>Issue a commemorative ${c.note.den.toLocaleString('en-US')} note</button><button type="button" class="cst-b cst-out" data-cst="comm" data-v="coin"${wait?' disabled':''}>Issue a commemorative ${c.coin.den} coin</button></div>
  <p class="hint">${wait?`The next commemorative can be issued from ${esc(fmtDate(last.t+7*DAY))}.`:'One a week. It is struck in today’s saved design, overprinted for the event, and kept in the museum.'}</p>
  ${(n.cuC||[]).length?`<div class="cst-cms">${cstCommFigs(n)}</div>`:''}`;
}
function cstCommIssue(k){
  const n=S.nation,last=(n.cuC||[]).slice(-1)[0];if(last&&Date.now()-last.t<7*DAY){toast('One commemorative a week. The next one can be issued from '+fmtDate(last.t+7*DAY)+'.');return;}
  const ev=cuStr(CST.cev,40)||((n.founded?new Date(n.founded).getUTCFullYear()+' ':'')+'Founding of '+n.name).slice(0,40),c=cuOf(n),d=CU.d,dd=cstCur()[1];
  const m=clone(n);m.cuC=(n.cuC||[]).concat({t:Date.now(),k,ev,den:k==='coin'?dd.coin.den:dd.note.den,c:cuClean(n.cur)||{}}).slice(-CU_COMMS);commit(m);
  toast(`A commemorative ${k==='coin'?dd.coin.den+' coin':dd.note.den.toLocaleString('en-US')+' note'} for “${ev}” is issued, in your saved design. It is in the museum.`);cstPaint();
}
/* ── the region's Note of the Month: nations enter their saved note, every nation of the region has one vote a month
   (kept on its own record, so every player counts the same votes) ── */
function cstMonth(k){const d=new Date();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+k);return d.toISOString().slice(0,7);}
function cstRegion(){let T=null;try{T=territory();}catch(e){}const L=T&&T.list?T.list.filter(x=>x&&x.n&&!x.npc&&!x.hid&&!x.me):[];return S.nation?L.concat({id:myId(),n:S.nation,me:true}):L;}
function cstTally(m){const L=cstRegion(),ents=L.filter(x=>Array.isArray(x.n.cuE)&&x.n.cuE.includes(m)),v={};for(const x of L){const id=x.n.cuVo&&x.n.cuVo[m];if(id&&id!==x.id)v[id]=(v[id]||0)+1;}
  return ents.map(x=>({x,v:v[x.id]||0})).sort((a,b)=>b.v-a.v||String(a.x.n.name).localeCompare(String(b.x.n.name)));}
function cstContest(n){
  const m=cstMonth(0),me=myId(),T=cstTally(m),W=cstTally(cstMonth(-1)).filter(r=>r.v>0)[0],mine=Array.isArray(n.cuE)&&n.cuE.includes(m),my=n.cuVo&&n.cuVo[m];
  const mon=new Date(m+'-01T12:00:00Z').toLocaleDateString('en-GB',{month:'long',timeZone:'UTC'});
  return `<h3 class="cst-sub">Note of the Month · ${esc(mon)}</h3>
  ${W?`<p class="cst-chip ok">Last month: the ${esc(cuOf(W.x.n).nm)} of ${esc(W.x.n.name)}, ${W.v} vote${W.v===1?'':'s'}</p>`:''}
  <p class="hint">Enter your saved note; every nation of the region has one vote a month and may change it until the month ends.</p>
  ${mine?'<p class="hint">Your note is entered.</p>':`<button type="button" class="cst-b cst-pri" data-cst="enter">Enter my note</button>`}
  ${T.length?`<ul class="cst-ents">${T.map(({x,v})=>{const self=x.id===me,on=my===x.id;return `<li>${cuNoteSVG(x.n,cuOf(x.n),{mini:1,cls:'cst-ent-n',hz:1})}<span><b>${esc(x.n.name)}</b><br><span class="hint">${v} vote${v===1?'':'s'}</span></span>${self?'<span class="hint">Yours</span>':`<button type="button" class="cst-b cst-out${on?' on':''}" data-cst="vote" data-v="${esc(x.id)}" aria-pressed="${on}">${on?'Your vote':'Vote'}</button>`}</li>`;}).join('')}</ul>`:'<p class="hint">No notes are entered yet this month.</p>'}`;
}
function cstEnter(){const n=S.nation,m=cstMonth(0),x=clone(n);x.cuE=[...new Set((n.cuE||[]).concat(m))].slice(-2);commit(x);toast('Your saved note is entered in this month’s Note of the Month.');cstPaint();}
function cstVote(id){const n=S.nation,m=cstMonth(0),x=clone(n);x.cuVo=Object.fromEntries(Object.entries(Object.assign({},n.cuVo,{[m]:id})).sort().slice(-2));commit(x);toast('Your vote is counted. You can change it until the month ends.');cstPaint();}
function cstHistHTML(){return `<div class="cst-hist" aria-label="History"><span class="hint">History</span>${CST.hist.length?CST.hist.map((h,i)=>`<button type="button" class="cst-b" data-cst="jump" data-i="${i}" title="Go back to before this">${esc(h.l)}</button>`).join(''):'<span class="hint">Your changes will be listed here; click one to go back to before it.</span>'}</div>`;}
/* ── the coin, in the same Studio: both faces, the whole set to scale, its own tabs ── */
const CST_CTABS={metal:'Metal',faces:'Faces',edge:'Rim & edge',field:'Field',cfx:'Effects',words:'Lettering',marks:'Marks',issue:'Issue'};
function cstSeeDeco(){const see=CST.see;return see==='wallet'?'<div class="cst-wallet" aria-hidden="true"></div>':see==='hand'?'<div class="cst-thumb" aria-hidden="true"></div>':see==='worn'?'<div class="cst-worn" aria-hidden="true"></div>':'';}
function cstCoinStage(n,t,c){
  const d=cstSeeDeco(),set=CU_COINS.map((v,i)=>{const cc=Object.assign({},c,{coin:Object.assign({},c.coin,{den:v})});return `<span class="cst-cs" style="width:${c.coin.st===1?Math.round(52*cuCoinScale(c.coin,v)):34+i*7}px">${cuCoinSVG(t,cc,{mini:1})}<i>${v}</i></span>`;}).join('');
  return `<div class="cst-cv" id="cst-cv" data-see="${CST.see}"><div class="cst-notes" style="transform:translate(${CST.px}px,${CST.py}px) scale(${CST.z})">
    <figure class="cst-fig cst-cfig"><div class="cst-pap">${cuCoinSVG(t,c,{cls:'cst-coin'})}${d}</div><figcaption>Face</figcaption></figure>
    <figure class="cst-fig cst-cfig"><div class="cst-pap">${cuCoinBackSVG(t,c,{cls:'cst-coin'})}${d}</div><figcaption>Other side</figcaption></figure>
    <figure class="cst-fig cst-cset"><div class="cst-csets">${set}</div><figcaption>${c.coin.st===1?'The coin set: each value in the metal and size its place gives it':'The whole set, each value a little larger'}</figcaption></figure>
  </div></div>${cstHistHTML()}`;
}
function cstCoinLeft(n,t,c){
  const K=c.coin,D=CU.d.coin||{};
  return `<div class="cst-ph">Coin</div><div class="cst-insp">
  <p class="hint">One design strikes every value of the set; pick a value along the bottom to see it.</p>
  ${cstRange('Device size','dsz',D.dsz||1,.6,1.4,.05,Math.round((D.dsz||1)*100)+'%')}${cstRange('Device height','dy',D.dy||0,-12,12,.5)}
  <div class="cst-grid"><span>Metal</span><span>${esc((CU_METALS[K.met]||CU_METALS.bi)[0])}</span><span>Shape</span><span>${esc(CU_SHAPES[K.shape]||'')}</span><span>Finish</span><span>${esc(CU_FINS[K.fin]||'Bright')}</span></div>
  ${K.shape==='holed'||K.shape==='sqhole'?'<p class="hint">A holed coin has no device on its face, and its value sits below the hole.</p>':''}</div>`;
}
function cstCoinRight(n,t,c){
  const K=c.coin,D=CU.d.coin||{},tab=CST.ctab;let b='';
  const MT=cstLockOpts(Object.fromEntries(Object.entries(CU_METALS).map(([k,v])=>[k,v[0]])),'met');
  if(tab==='metal')b=`${cstSeg('Metal','coin.met',MT,K.met)}${K.met==='bi'?cstSeg('The ring','coin.ring',MT.filter(x=>x[0]!=='bi'),K.ring||'gold')+cstSeg('The core','coin.core',MT.filter(x=>x[0]!=='bi'),K.core||'silver'):''}${cstSeg('Shape','coin.shape',cstLockOpts(CU_SHAPES,'shape'),K.shape)}${K.shape==='poly'?cstRange('Sides','sides',K.sides||11,7,15,1):''}${cstSeg('Finish','coin.fin',Object.entries(CU_FINS),K.fin||'bright')}`;
  else if(tab==='faces')b=`${cstSeg('On the face','coin.emb',cstLockOpts(CU_CEMB,'emb'),K.emb)}${cstSeg('On the other side','coin.rev',Object.entries(CU_REVS),K.rev||'value')}${cstSeg('Enamel inlay on the 50','coin.enm',[['','None'],['flag','The flag'],['arms','The arms']],K.enm||'')}${K.enm&&K.den!==50?'<p class="hint">Pick the 50 along the bottom to see the inlay.</p>':''}`;
  else if(tab==='marks'){const cities=[...new Set([n.capital].concat((n.cities||[]).map(x=>x&&x.nm)).filter(Boolean))].slice(0,10);
    b=`${cstSeg('Privy mark','coin.pv',[['','None']].concat(Object.entries(CU_PRIVY)),K.pv||'')}${cstSeg('Struck at','coin.mm',[['','No mint mark']].concat(cities.map(x=>[x,x])),K.mm||'')}<p class="hint">The mint’s first letter sits left of the value, the privy mark right of it, as collectors look for.</p>`;}
  else if(tab==='cfx')b=`${cstSeg('Patina','coin.ptn',[['','None'],[1,'Green in the recesses']],K.ptn?1:'')}${cstSeg('Toning','coin.ton',[['','None'],[1,'Rainbow toning round the edge']],K.ton?1:'')}${cstSeg('Frosted device','coin.frost',[['','No'],[1,'Frosted picture on the field']],K.frost?1:'')}${cstRange('Wear','wear',D.wear||0,0,1,.05,(D.wear||0)?Math.round(D.wear*100)+'%':'Mint')}<p class="hint">Effects show on both faces of every value.</p>`;
  else if(tab==='issue')b=cstIssueTab(n,t,c);
  else if(tab==='edge')b=`${cstSeg('Rim','coin.rim',Object.entries(CU_RIMS),K.rim||'beaded')}${cstSeg('Edge','coin.edge',[['','Smooth']].concat(Object.entries(CU_EDGES)),K.edge||'')}`;
  else if(tab==='field')b=`${cstSeg('Behind the device','coin.fld',Object.entries(CU_FIELDS),K.fld||'guil')}`;
  else b=`<div class="cst-row"><label class="cst-lab" for="cst-t-ins">Round the top</label><input class="input" id="cst-t-ins" data-cst-txt="coin.ins" maxlength="28" value="${esc(D.ins||'')}" placeholder="${esc(String(n.name||'').toUpperCase())}"></div>
    <div class="cst-row"><label class="cst-lab" for="cst-t-lo">Round the foot</label><input class="input" id="cst-t-lo" data-cst-txt="coin.lo" maxlength="28" value="${esc(D.lo||'')}" placeholder="A motto, or leave it for the year"></div>
    ${cstSeg('Mint year','coin.yr',[[1,'Shown'],[0,'None']],K.yr)}${+c.sn>1?cstSeg('Value in','coin.dk',[['u',c.pl.split(' ').pop()],['s',plural(c.su)]],K.dk):''}`;
  return `<div class="cst-tabs" role="tablist">${Object.entries(CST_CTABS).map(([k,l])=>`<button type="button" role="tab" class="cst-tab${k===tab?' on':''}" data-cst="ctab" data-v="${k}" aria-selected="${k===tab}">${l}</button>`).join('')}</div><div class="cst-tp">${b}</div>`;
}
function cstCoinFilm(n,t,c){const K=c.coin;return `<span class="cst-film-l">Coins</span>${CU_COINS.map(v=>`<button type="button" class="cst-card cst-ccard${v===K.den?' on':''}" data-cst="cden" data-v="${v}" aria-pressed="${v===K.den}">${cuCoinSVG(t,Object.assign({},c,{coin:Object.assign({},K,{den:v})}),{mini:1})}<span>${v}</span></button>`).join('')}`;}
function cstMiniBox(){const z=CST.z,el=document.getElementById('cst-cv'),W=el?el.clientWidth:800,H=el?el.clientHeight:400;const w=100/z,h=100/z,l=50-w/2-CST.px/(W*z)*100,tp=50-h/2-CST.py/(H*z)*100;return `left:${cuR2(Math.max(0,Math.min(100-w,l)))}%;top:${cuR2(Math.max(0,Math.min(100-h,tp)))}%;width:${cuR2(w)}%;height:${cuR2(h)}%`;}
function cstFilm(n,t,c){
  const N=c.note,ov=N.ov||{};
  return `<span class="cst-film-l">Series</span>${CU_DENOMS.map(v=>`<button type="button" class="cst-card${v===N.den?' on':''}" data-cst="den" data-v="${v}" aria-pressed="${v===N.den}" style="--k:${cuDenScale(v,N.ds).toFixed(3)}">${cuNoteSVG(t,c,{den:v,mini:1,cls:'cst-film-n'})}<span>${v.toLocaleString('en-US')}${ov[v]&&(ov[v].c1||ov[v].c2)?' <i class="cst-ovr">own colours</i>':''}</span></button>`).join('')}`;
}
/* ── the tabs ── */
const CST_TABS={style:'Style',back:'Back',colour:'Colour',type:'Type',guil:'Guilloché',orn:'Ornament',sec:'Security',fx:'Effects',issue:'Issue',talk:'Region'};
function cstSeg(lab,f,opts,cur,lk){return `<div class="cst-row"><span class="cst-lab">${lab}</span><div class="cst-seg">${opts.map(([v,l,locked,how])=>`<button type="button" class="cst-b${String(cur)===String(v)?' on':''}${locked?' lk':''}" data-cst="${locked?'locked':'set'}" data-f="${f}" data-v="${esc(String(v))}" aria-pressed="${String(cur)===String(v)}"${locked?` title="${esc(how||'')}"`:''}>${locked?CZ_LOCK:''}${esc(l)}</button>`).join('')}</div></div>`;}
function cstRange(lab,k,v,min,max,step,shown){return `<div class="cst-row"><label class="cst-lab" for="cst-r-${k}">${lab} <b id="cst-v-${k}">${shown!=null?shown:v}</b></label><input type="range" id="cst-r-${k}" data-cst-in="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></div>`;}
function cstLockOpts(obj,lk){const mine=czMine();return Object.entries(obj).map(([v,l])=>{const u=CU_LOCK[lk]&&CU_LOCK[lk][v];return [v,l,!!u&&!mine.has(u)&&!shopIs(u),u?unlockHow(u):''];});}
function cstRight(n,t,c){
  const N=c.note,d=CU.d,D=d.note||{},tab=CST.tab;let b='';
  if(tab==='style'){
    const ks=Object.keys(CU_FLAV);
    b=`<div class="cst-row"><span class="cst-lab">Presets</span><div class="cst-seg">${ks.map(k=>`<button type="button" class="cst-b" data-cst="preset" data-v="${k}">${esc(CU_FLAV[k].nm)}</button>`).join('')}</div></div>
    ${cstSeg('Orientation','note.or',[['','Horizontal'],['v','Vertical']],D.or||'')}
    ${cstSeg('Layout','note.lay',Object.entries(CU_LAYS),N.lay)}
    ${cstSeg('Era','note.era',Object.entries(CU_ERAS).map(([v,l])=>[v,l,!cuEraOpen(n,v),CU_ERA_HOW[v]]),cuEraOf(n,N.era))}
    ${cstSeg('Vignette','note.por',cstLockOpts(CU_POR,'por'),N.por)}
    ${cstSeg('Emblem','note.emb',Object.entries(CU_EMBS),N.emb)}
    ${N.emb==='cameo'?cstSeg('Second portrait','note.p2',Object.entries(CU_P2),D.p2||'leader'):''}
    ${cstSeg('Flag','note.fl',Object.entries(CU_FLS),N.fl)}
    ${cstSeg('Engraving','note.pat',cstLockOpts(CU_PATS,'pat'),N.pat)}
    ${cstSeg('Security strip','note.strip',cstLockOpts(CU_STRIPS,'strip'),N.strip)}
    ${cstSeg('Watermark','note.wm',[['','The vignette'],['arms','The arms'],['cap','The capital'],['none','None']],D.wm||'')}
    <div class="cst-row"><label class="cst-lab" for="cst-t-mt">Microtext round the frame</label><input class="input" id="cst-t-mt" data-cst-txt="note.mt" maxlength="48" value="${esc(D.mt||'')}" placeholder="${esc(('Bank of '+n.name).toUpperCase())}"></div>
    <div class="cst-row"><label class="cst-lab" for="cst-t-mo">Motto</label><input class="input" id="cst-t-mo" data-cst-txt="mo" maxlength="48" value="${esc(d.mo||'')}" placeholder="${esc(n.motto||'In Paperwork We Trust')}"></div>
    ${cstSeg('Sizes through the series','note.ds',[['','A little larger']].concat(Object.entries(CU_DSS)),D.ds||'')}
    <div class="cst-row"><span class="cst-lab">One look</span><button type="button" class="cst-b cst-out" data-cst="look">Match my passport to this note</button><span class="hint">The passport cover and its visa stamps take the note’s typeface and frame.</span></div>
    ${D.rx?`<p class="hint">Remixed from the ${esc(D.rx)} note. <button type="button" class="linkish small" data-cst="unrx">Drop the credit</button></p>`:''}`;
  }else if(tab==='colour'){
    const den=N.den,ov=(x=>x&&(x.c1||x.c2)?x:null)((D.ov||{})[den]),one=CST.one,cur=k=>one&&ov&&ov[k]?ov[k]:(D[k]||N[k]);
    const flagC=(n.flag&&n.flag.c||[]).map(cuHex).filter(Boolean),arms=(()=>{try{return Object.values(CZ_TINCT).map(x=>x[1].toUpperCase());}catch(e){return [];}})();
    const T=cuTok(t,c,den,den),r=cuContrast(T.c1,T.ink);
    const col=k=>`<div class="cst-row"><label class="cst-lab" for="cst-c-${k}">${k==='c1'?'Main colour':'Second colour'} <b class="cst-mono">${esc(cur(k)||'')}</b></label><div class="cst-sws"><input type="color" id="cst-c-${k}" data-cst-col="${k}" value="${esc((cur(k)||'#1D6A5C').toLowerCase())}">${[...new Set(flagC.concat(arms.slice(0,8)))].slice(0,12).concat(Object.keys(CU_SWATCH)).map(h=>`<button type="button" class="cst-sw" style="background:${h}" data-cst="sw" data-k="${k}" data-v="${h}" aria-label="${h}${flagC.includes(h)?', from your flag':CU_SWATCH[h]?', '+CU_SWATCH[h]:''}" title="${esc(CU_SWATCH[h]||h)}"></button>`).join('')}</div></div>`;
    b=`<div class="cst-row"><span class="cst-lab">Colours for</span><div class="cst-seg"><button type="button" class="cst-b${one?'':' on'}" data-cst="one" data-v="0" aria-pressed="${!one}">The whole series</button><button type="button" class="cst-b${one?' on':''}" data-cst="one" data-v="1" aria-pressed="${one}">The ${den.toLocaleString('en-US')} only</button></div></div>
    ${col('c1')}${col('c2')}
    <div class="cst-seg"><button type="button" class="cst-b cst-out${CST.lockc.c1?' on':''}" data-cst="lockc" data-v="c1" aria-pressed="${!!CST.lockc.c1}">${CST.lockc.c1?'🔒':'🔓'} Main</button><button type="button" class="cst-b cst-out${CST.lockc.c2?' on':''}" data-cst="lockc" data-v="c2" aria-pressed="${!!CST.lockc.c2}">${CST.lockc.c2?'🔒':'🔓'} Second</button><span class="hint">A locked colour stays when you try a preset, a harmony or a remix.</span></div>
    ${cstSeg('Rainbow printing','note.rb',[['','Off'],[1,'The ground blends into the second colour']],D.rb?1:'')}
    <div class="cst-row"><span class="cst-lab">Second colour from the main one</span><div class="cst-seg">${[['comp','Complement'],['triad','Triad'],['split','Split'],['analog','Neighbour']].map(([k,l])=>`<button type="button" class="cst-b" data-cst="harm" data-v="${k}" title="${esc(cstHarm(cur('c1'),k))}"><i class="cst-dot" style="background:${cstHarm(cur('c1'),k)}"></i>${l}</button>`).join('')}</div></div>
    ${'EyeDropper' in window?`<button type="button" class="cst-b" data-cst="drop">Pick a colour from the screen</button>`:''}
    <p class="cst-chip ${r>=4.5?'ok':'w'}">The value reads at ${r.toFixed(1)} : 1 ${r>=4.5?'(easy to read)':'(hard to read)'}${T.moved?'. The main colour prints a little '+(T.dark?'darker':'lighter')+' to keep it legible.':''}</p>
    ${one&&ov?`<div class="cst-seg"><button type="button" class="cst-b cst-out" data-cst="ovall">Copy these colours to every value</button></div>`:''}
    <div class="cst-row"><span class="cst-lab">Palettes</span><div class="cst-seg">${(n.cuP||[]).map((P,i)=>`<button type="button" class="cst-b cst-out" data-cst="pal" data-v="${i}" title="Use ${esc(P.nm)}"><i class="cst-dot" style="background:${P.c1}"></i><i class="cst-dot" style="background:${P.c2}"></i>${esc(P.nm)}</button>`).join('')}<button type="button" class="cst-b cst-out" data-cst="palsave">Save these colours</button>${(n.cuP||[]).length?`<button type="button" class="cst-b cst-out" data-cst="paldel">Delete the last palette</button>`:''}</div></div>
    ${one&&ov?`<button type="button" class="cst-b" data-cst="ov0">Give the ${den.toLocaleString('en-US')} the series colours again</button>`:''}`;
  }else if(tab==='type'){
    const era=cuEraOf(n,N.era);
    b=`${cstSeg('Typefaces ('+CU_ERAS[era]+')','note.tp',[0,1,2].map(i=>[i,cuPairName(cuFonts(era,i))]),N.tp||0)}
    ${cstRange('Letter-spacing','ls',+D.ls||0,-.5,3,.1,(+D.ls||0).toFixed(1))}
    ${cstSeg('Case','note.cs',[['','CAPITALS'],['t','Title Case'],['s','Small Caps']],D.cs||'')}
    ${cstSeg('The value in','note.vf',[['','Display face'],['t','Title face'],['m','Figures (mono)']],D.vf||'')}`;
  }else if(tab==='guil'){
    const on=N.pat==='seeded'&&Array.isArray(D.gp),g=Array.isArray(D.gp)?D.gp:[7,.6,3,.35];
    b=on?`${cstRange('Petals','g0',g[0],3,15,1)}${cstRange('Depth','g1',g[1],.1,1,.05)}${cstRange('Lines','g2',g[2],1,8,1)}${cstRange('Line weight','g3',g[3],.1,1.2,.05)}
      <div class="cst-seg"><button type="button" class="cst-b" data-cst="gshuf">Shuffle</button><button type="button" class="cst-b" data-cst="goff">Back to an engraving</button></div>
      <p class="hint">Your guilloché is drawn from these four numbers and your nation’s seed, so no other nation’s matches it.</p>`
      :`<p class="hint">Design your own guilloché, the fine looping lines behind the note, instead of a ready engraving.</p><button type="button" class="cst-b cst-pri" data-cst="gon">Design my guilloché</button>`;
  }else if(tab==='orn'){
    b=`${cstSeg('Corners','note.ros',[['','None']].concat(CU_ROS.map(k=>[k,k[0].toUpperCase()+k.slice(1)])),D.ros||'')}
    ${cstSeg('Border band','note.bd',[['','None']].concat(CU_BANDS.map(k=>[k,{plain:'Plain',wave:'Wave',rope:'Rope',key:'Greek key'}[k]])),D.bd||'')}
    ${D.bd?cstRange('Repeats','bdn',D.bdn||20,8,40,1)+cstRange('Thickness','bdw',D.bdw||1,.3,3,.1):''}
    ${N.lay==='minimal'?'<p class="hint">The Minimal layout leaves ornaments off. Choose another layout to see them.</p>':''}`;
  }else if(tab==='sec'){
    const C=(()=>{try{return cabOf(n);}catch(e){return {};}})(),sg=Array.isArray(D.sg)?D.sg:[];
    b=`${cstSeg('Clear window','note.win',[['','None']].concat(Object.entries(CU_WINS)),D.win||'')}
    ${cstSeg('Value ink','note.ink',[['','Printed']].concat(Object.entries(CU_INKS)),D.ink||'')}
    ${cstSeg('See-through mark','note.reg',[['','The symbol']].concat(Object.entries(CU_REGS)),D.reg||'')}
    ${cstSeg('Serial numbers','note.ser',[['','Growing']].concat(Object.entries(CU_SERS)),D.ser||'')}
    <div class="cst-row"><label class="cst-lab" for="cst-t-pre">Serial letters</label><input class="input" id="cst-t-pre" data-cst-txt="note.pre" maxlength="2" value="${esc(D.pre||'')}" placeholder="Two letters, or leave empty" style="text-transform:uppercase"></div>
    <div class="cst-row"><span class="cst-lab">Signed by the leader and</span><div class="cst-seg">${PORTFOLIOS.map(([k,,t])=>{const on=sg.includes(k),m=C[k];return `<button type="button" class="cst-b${on?' on':''}" data-cst="sgt" data-v="${k}" aria-pressed="${on}"${m&&m.nm?` title="${esc(m.nm)}"`:''}>${esc(t.replace(/^Minister of /,'').replace(/ Minister$/,''))}</button>`;}).join('')}</div><span class="hint">Up to two ministers. With none chosen, the Finance Minister signs.</span></div>`;
  }else if(tab==='back'){
    b=`<p class="hint">The back of every note in the series. Front + back shows it beside the front.</p>
    ${cstSeg('Picture','note.bk',Object.entries(CU_BKS).map(([k,l])=>[k==='map'?'':k,l]),D.bk||'')}
    <div class="cst-row"><label class="cst-lab" for="cst-t-bkt">Caption over the picture</label><input class="input" id="cst-t-bkt" data-cst-txt="note.bkt" maxlength="40" value="${esc(D.bkt||'')}" placeholder="Leave empty for the usual caption"></div>
    ${cstSeg('Engraving','note.bkp',[['','Engraved waves']].concat(cstLockOpts(Object.fromEntries(Object.entries(CU_PATS).filter(([k])=>!['seeded','banner','waves'].includes(k))),'pat')),D.bkp||'')}
    ${cstSeg('Layout','note.bkly',[['','Picture beside the text'],['flip','Mirrored'],['wide','A wide picture']],D.bkly||'')}${N.or==='v'?'<p class="hint">The layout is for horizontal notes; a vertical back keeps its picture at the top.</p>':''}
    ${cstSeg('Picture frame','note.bkfr',[['','Rectangle'],['oval','Oval'],['arch','Arch'],['none','None']],D.bkfr||'')}
    ${cstRange('Picture size','bks',D.bks||1,.7,1.3,.05,Math.round((D.bks||1)*100)+'%')}
    ${cstSeg('Ground','note.bkg',[['','The main colour'],['c2','The second colour']],cuHex(D.bkc)?'own':D.bkg||'')}
    <div class="cst-row"><label class="cst-lab" for="cst-c-bkc">Or a colour of its own <b class="cst-mono">${esc(cuHex(D.bkc)||'')}</b></label><div class="cst-sws"><input type="color" id="cst-c-bkc" data-cst-bkc="1" value="${esc((cuHex(D.bkc)||cuHex(N.c2)||'#6A3DB3').toLowerCase())}">${Object.keys(CU_SWATCH).map(h=>`<button type="button" class="cst-sw" style="background:${h}" data-cst="bkc" data-v="${h}" aria-label="${esc(CU_SWATCH[h])}" title="${esc(CU_SWATCH[h])}"></button>`).join('')}${cuHex(D.bkc)?`<button type="button" class="cst-b cst-out" data-cst="bkc" data-v="">No colour of its own</button>`:''}</div></div>
    ${cstSeg('Value','note.bkvs',[['s','Smaller'],['','As it is'],['l','Larger']],D.bkvs||'')}
    ${cstSeg('Value in words','note.bkw',[['','Shown'],[0,'Left out']],D.bkw===0?0:'')}
    ${cstSeg('Motto','note.bkm',[['','Not on the back'],[1,'Under the bank’s name']],D.bkm===1?1:'')}
    ${cstSeg('National symbols','note.bkf',[['','Shown'],[0,'Left out']],D.bkf===0?0:'')}`;
  }else if(tab==='fx'){
    const fx=D.fx||{};
    b=`<p class="hint">Every layer takes an effect of its own in Layers, on the left. These work on the whole note.</p>
    ${cstSeg('Iridescent stripe','note.irs',[['','None'],[1,'A pearly band across the front']],D.irs?1:'')}
    ${cstSeg('Paper','note.prl',[['','Plain'],[1,'Pearlescent']],D.prl?1:'')}
    ${cstSeg('Hidden under UV light','note.uvp',[['','Nothing']].concat(Object.entries(CU_UVP)),D.uvp||'')}
    ${cstRange('Age','age',D.age||0,0,1,.05,(D.age||0)?Math.round(D.age*100)+'%':'New')}
    <div class="cst-row"><span class="cst-lab">Layer effects in use</span><span class="hint">${Object.keys(fx).length?Object.entries(fx).map(([k,v])=>esc(k)+': '+esc(CU_FXS[v])).join(' · '):'None yet'}</span></div>
    <p class="hint">Only under UV and the UV picture show in See it › Under UV light. Heat-sensitive ink fades while the pointer rests on the note. Holographic layers shift colour slowly.</p>`;
  }else if(tab==='issue'){b=cstIssueTab(n,t,c);
  }else{
    const ask=cstAskT(),me=myId(),lines=ask&&typeof RGC!=='undefined'&&Array.isArray(RGC.list)?RGC.list.filter(m=>m&&m.t>ask&&m.a!==me&&!m.tm&&!(typeof dmBlocked==='function'&&dmBlocked(m.a))).slice(-20):[];
    b=`<p class="hint">Ask your region what they think before you issue the notes. Their answers in the region chat show here.</p>
    <button type="button" class="cst-b cst-pri" data-cst="ask">Ask my region</button>
    ${ask?`<p class="hint">Asked ${esc(fmtDate(ask))}.</p>${lines.length?`<ul class="cst-talk">${lines.map(m=>`<li><b>${esc(rgcName(m))}</b> ${esc(String(m.x||'').slice(0,240))}</li>`).join('')}</ul>`:'<p class="hint">No answers yet.</p>'}`:''}
    ${cstContest(n)}`;
  }
  return `<div class="cst-tabs" role="tablist">${Object.entries(CST_TABS).map(([k,l])=>`<button type="button" role="tab" class="cst-tab${k===tab?' on':''}" data-cst="tab" data-v="${k}" aria-selected="${k===tab}">${l}</button>`).join('')}</div><div class="cst-tp">${b}</div>`;
}
function cstHarm(hex,k){
  const h0=cuHex(hex)||'#1D6A5C',[r,g,b]=[1,3,5].map(i=>parseInt(h0.slice(i,i+2),16)/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;
  let h=0,s=0;if(d){s=d/(1-Math.abs(2*l-1));h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;}
  const H=(h+{comp:180,triad:120,split:150,analog:30}[k]+360)%360,C=(1-Math.abs(2*l-1))*s,X=C*(1-Math.abs((H/60)%2-1)),m=l-C/2;
  const [a,bb,cc]=H<60?[C,X,0]:H<120?[X,C,0]:H<180?[0,C,X]:H<240?[0,X,C]:H<300?[X,0,C]:[C,0,X];
  return '#'+[a,bb,cc].map(v=>Math.round((v+m)*255).toString(16).padStart(2,'0')).join('').toUpperCase();
}
/* ── proof: what a printer would warn about ── */
function cstProof(){
  const n=cstN();if(!n||!CU.d)return [];const [t,c]=cstCur(),N=c.note,out=[],T=cuTok(t,c,N.den,N.den),r=cuContrast(T.c1,T.ink),lop=N.lop||{};
  out.push(r>=4.5?{ok:1,t:`The value reads at ${r.toFixed(1)} : 1`}:{t:`The value reads at only ${r.toFixed(1)} : 1`});
  if(lop.text===0)out.push({t:'The text layer is hidden: the note shows no value'});
  if(cuContrast(T.rule,T.c1)<1.2)out.push({t:'The frame barely shows against the ground'});
  const ks=Object.keys(CU_PARTS).filter(k=>cstHas(k,N)&&!(lop[CU_PARTS[k].ly]===0)),B={};for(const k of ks)B[k]=cstBox(k,N);
  const SF=cstGeo(N).safe;for(const k of ks){const b=B[k],o=Math.max(SF[0]-b.x,SF[1]-b.y,b.x+b.w-SF[2],b.y+b.h-SF[3]);if(o>1)out.push({k,t:`The ${CU_PARTS[k].l.toLowerCase()} reaches ${Math.round(o)} past the safe edge`});}
  for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++){const a=B[ks[i]],b=B[ks[j]],w=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),h=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
    if(w>0&&h>0&&w*h>.15*Math.min(a.w*a.h,b.w*b.h)&&(N.pos&&(N.pos[ks[i]]||N.pos[ks[j]])))out.push({k:ks[j],t:`The ${CU_PARTS[ks[i]].l.toLowerCase()} and the ${CU_PARTS[ks[j]].l.toLowerCase()} overlap`});}
  const tq=N.pos&&N.pos.t;if(tq&&tq[2]<.8)out.push({k:'t',t:'The value is small to read at a glance'});
  if(out.length===1&&out[0].ok)out.push({ok:1,t:'Every part sits inside the safe edge'});
  return out;
}
/* ── comments: a line in the region chat asks; the lines after it show in the Studio ── */
function cstAskT(){try{return +localStorage.getItem('edictum.cst.ask.'+myId())||0;}catch(e){return 0;}}
function cstAsk(){
  const n=cstN();if(typeof rgcOn!=='function'||!rgcOn()){toast('The region chat is off, so your region cannot be asked here. Turn it on in Settings › Chat.');return;}
  const [,c]=cstCur();try{localStorage.setItem('edictum.cst.ask.'+myId(),String(Date.now()));}catch(e){}
  try{rgcHome();}catch(e){}rgcOpen(true);requestAnimationFrame(()=>{const ta=document.getElementById('rgc-x');if(ta&&!ta.value){ta.value=`I am designing new banknotes for the ${c.nm} of ${n.name}. What would you change?`;rgcGrow(ta);ta.focus();}});
  cstPaint();
}
/* ── remix: a neighbour's note as a starting point, with credit ── */
function cstRemixList(){let T;try{T=territory();}catch(e){return [];}const me=S.nation;return T&&T.list?T.list.filter(x=>x&&x.n&&!x.npc&&!x.me&&!x.hid&&x.n!==me&&x.n.cur&&x.n.cur.note&&x.id).slice(0,40):[];}
function cstRemix(id){
  const x=cstRemixList().find(r=>r.id===id);if(!x)return;const o=clone(cuOf(x.n).note);delete o.ov;
  cstDo('Remixed the '+x.n.name+' note',()=>{const d=CU.d,keep={};for(const k of ['c1','c2'])if(CST.lockc[k]&&d.note)keep[k]=d.note[k];d.note=Object.assign(o,{den:d.note&&d.note.den||o.den,rx:x.n.name},keep);});
  toast(`The ${x.n.name} note is your starting point. Its name stays on your design as credit until you drop it.`);cstPaint();
}
/* ── versions ── */
function cstVersions(f){const n=cstN(),m=clone(n);m.cuV=f(Array.isArray(n.cuV)?n.cuV.slice():[]).slice(-CU_VERS);if(!m.cuV.length)delete m.cuV;commit(m);}
function cstVerSave(){
  const d=CU.d,V=Array.isArray(cstN().cuV)?cstN().cuV:[],nm=`Version ${V.length+1}`;
  const c=cuClean({nm:d.nm,pl:d.pl,cd:d.cd,sy:d.sy,su:d.su,sn:d.sn,sp:d.sp,nf:d.nf,mo:d.mo,note:d.note,coin:d.coin})||{};
  cstVersions(L=>L.concat({nm,t:Date.now(),c}));toast(`Saved as “${nm}”${V.length>=CU_VERS?`. Only the last ${CU_VERS} are kept, so the oldest is gone`:''}.`);
}
/* ── export: a specimen to keep ── */
function cstSpec(svg){return svg.replace(/<\/svg>$/,`<text x="160" y="92" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="30" letter-spacing="8" fill="#C0392B" opacity=".55" transform="rotate(-12 160 80)">SPECIMEN</text></svg>`).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ');}
function cstDown(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);}
function cstExport(kind){
  const [t,c]=cstCur(),N=c.note,CO=CST.mode==='coin',base=CO?`${c.cd}-coin-${c.coin.den}`.toLowerCase():`${c.cd}-${N.den}`.toLowerCase();
  const f=CO?cuCoinSVG(t,c,{}).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '):cstSpec(cuNoteSVG(t,c,{nocache:1})),b=CO?cuCoinBackSVG(t,c,{}).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '):cstSpec(cuNoteBackSVG(t,c,{}));
  if(kind==='svg'){cstDown(new Blob([f],{type:'image/svg+xml'}),base+'-front.svg');setTimeout(()=>cstDown(new Blob([b],{type:'image/svg+xml'}),base+'-back.svg'),300);toast('The front and back are saved as specimens.');return;}
  const img=new Image(),u=URL.createObjectURL(new Blob([f],{type:'image/svg+xml'}));
  const vb=(f.match(/viewBox="0 0 (\d+) (\d+)"/)||[0,320,160]).slice(1).map(Number),k=1600/Math.max(vb[0],vb[1]);
  img.onload=()=>{const cv=document.createElement('canvas');cv.width=Math.round(vb[0]*k);cv.height=Math.round(vb[1]*k);const g=cv.getContext('2d');g.drawImage(img,0,0,cv.width,cv.height);URL.revokeObjectURL(u);cv.toBlob(bl=>{if(bl){cstDown(bl,base+'-front.png');toast('The front is saved as a picture.');}},'image/png');};
  img.onerror=()=>{URL.revokeObjectURL(u);toast('The picture could not be made in this browser. Export SVG instead.');};img.src=u;
}
/* ── issue a new series: the notes in use go to the museum ── */
function cstIssue(){
  const n=cstN();if(n.cuI&&Date.now()-n.cuI<DAY){toast('A new series can be issued once a day. Save your changes for now, and issue it tomorrow.');return;}
  if(!cuSave({issue:true}))return;CU.d=cuDraft(S.nation);CST.hist=[];CST.fut=[];cstPaint();
}
/* ── painting ── */
function cstPaint(only){
  const el=document.getElementById('cu-st');if(!el||!CST.on)return;const n=cstN();if(!n){cstClose();return;}if(!CU.d)CU.d=cuDraft(n);
  const [t,c]=cstCur();
  const CO=CST.mode==='coin',fS=CO?cstCoinStage:cstStage,fF=CO?cstCoinFilm:cstFilm,fL=CO?()=>cstCoinLeft(n,t,c):()=>cstLeft(n,c),fR=CO?cstCoinRight:cstRight;
  if(only==='stage'){const s=document.getElementById('cst-stage'),f=document.getElementById('cst-film'),l=document.getElementById('cst-left');if(s)s.innerHTML=fS(n,t,c);if(f)f.innerHTML=fF(n,t,c);if(l&&!l.contains(document.activeElement))l.innerHTML=fL();const bar=document.getElementById('cst-bar');if(bar)bar.innerHTML=cstBar(n,c);return;}
  const foc=document.activeElement&&el.contains(document.activeElement)?document.activeElement:null,fk=foc&&(foc.id||foc.dataset.cst&&foc.dataset.cst+':'+(foc.dataset.v||foc.dataset.k||foc.dataset.f||''));
  el.innerHTML=`<div id="cst-bar">${cstBar(n,c)}</div><div class="cst-main"><aside class="cst-pane" id="cst-left">${fL()}</aside><section class="cst-pane cst-stage" id="cst-stage">${fS(n,t,c)}</section><aside class="cst-pane" id="cst-right">${fR(n,t,c)}</aside></div><div class="cst-film" id="cst-film">${fF(n,t,c)}</div>`;
  if(fk){const x=document.getElementById(fk)||[...el.querySelectorAll('[data-cst]')].find(b=>b.dataset.cst+':'+(b.dataset.v||b.dataset.k||b.dataset.f||'')===fk);if(x)x.focus({preventScroll:true});}
}
/* ── dragging a part, or the whole view when zoomed in ── */
function cstPtDown(e){
  const ov=e.target.closest&&e.target.closest('.cst-ov');const cv=e.target.closest&&e.target.closest('#cst-cv');if(!cv||e.button>0)return;
  const N=cstCur()[1].note;
  if(ov){const hd=e.target.closest('[data-h]'),pt=e.target.closest('[data-part]');const k=hd?CST.sel:pt?pt.dataset.part:null;
    if(k){if(CST.lock[CU_PARTS[k].ly]){toast(`The ${CU_PARTS[k].ly} layer is locked. Unlock it in Layers to move this.`);return;}
      e.preventDefault();CST.sel=k;const r=ov.getBoundingClientRect(),b=cstBox(k,N);
      CST.drag={k,mode:hd?'size':'move',x0:e.clientX,y0:e.clientY,u:cstGeo(N).W/r.width,q:b.q.slice(),c0:b.c0,ov,started:false};ov.setPointerCapture(e.pointerId);cstPaint('stage');
      const o2=document.querySelector('#cst-cv .cst-ov');if(o2){CST.drag.ov=o2;o2.setPointerCapture(e.pointerId);}return;}}
  if(CST.z>1){e.preventDefault();CST.drag={mode:'pan',x0:e.clientX,y0:e.clientY,p0:[CST.px,CST.py]};cv.setPointerCapture(e.pointerId);}
}
function cstPtMove(e){
  const D=CST.drag;if(!D)return;
  if(D.mode==='pan'){CST.px=D.p0[0]+e.clientX-D.x0;CST.py=D.p0[1]+e.clientY-D.y0;const ns=document.querySelector('#cst-cv .cst-notes');if(ns)ns.style.transform=`translate(${CST.px}px,${CST.py}px) scale(${CST.z})`;const mb=document.querySelector('.cst-mini span');if(mb)mb.setAttribute('style',cstMiniBox());return;}
  const dx=(e.clientX-D.x0)*D.u/CST.z,dy=(e.clientY-D.y0)*D.u/CST.z;if(!D.started&&Math.abs(dx)+Math.abs(dy)<1)return;
  if(!D.started){D.started=true;cstDo(`${D.mode==='size'?'Resized':'Moved'} the ${CU_PARTS[D.k].l.toLowerCase()}`,()=>{});}
  let q=D.q.slice();CST.snap={};
  if(D.mode==='move'){q[0]=D.q[0]+dx;q[1]=D.q[1]+dy;
    if(!e.altKey){const N=cstCur()[1].note,G=cstGeo(N),tx=[G.mx].concat(Object.keys(CU_PARTS).filter(k=>k!==D.k&&cstHas(k,N)).map(k=>cstBox(k,N).cx)),ty=[G.my].concat(Object.keys(CU_PARTS).filter(k=>k!==D.k&&cstHas(k,N)).map(k=>cstBox(k,N).cy));
      const cx=D.c0[0]+q[0],cy=D.c0[1]+q[1],sx=tx.find(v=>Math.abs(v-cx)<3),sy=ty.find(v=>Math.abs(v-cy)<3);if(sx!=null){q[0]=sx-D.c0[0];CST.snap.x=sx;}if(sy!=null){q[1]=sy-D.c0[1];CST.snap.y=sy;}}
    q[0]=Math.max(-80,Math.min(80,Math.round(q[0]*2)/2));q[1]=Math.max(-50,Math.min(50,Math.round(q[1]*2)/2));}
  else{const P=cstGeo(cstCur()[1].note).V?CU_PARTS_V[D.k]:CU_PARTS[D.k].b,s=D.q[2]*(1+(dx+dy)/(P[2]+P[3]));q[2]=Math.max(.5,Math.min(1.8,Math.round(s*100)/100));}
  const N=cstNote();N.pos=Object.assign({},N.pos,{[D.k]:q});
  /* while dragging, only the part's group moves; the note is drawn again when the drag ends */
  const g=document.querySelector(`#cst-cv .cst-front [data-part="${D.k}"]`);if(g){const [cx,cy]=D.c0;g.setAttribute('transform',`translate(${cuR2(cx+q[0])} ${cuR2(cy+q[1])}) scale(${q[2]}) translate(${-cx} ${-cy})`);}
  const ov=document.querySelector('#cst-cv .cst-front .cst-ov');if(ov)ov.outerHTML=cstOverlay(cstCur()[1].note);
}
function cstPtUp(){const D=CST.drag;if(!D)return;CST.drag=null;CST.snap=null;if(D.mode!=='pan'&&D.started)cstPaint();}
function cstZoom(f){CST.z=Math.max(.5,Math.min(4,Math.round(CST.z*f*100)/100));if(CST.z<=1){CST.px=0;CST.py=0;}cstPaint('stage');}
/* ── input ── */
document.addEventListener('pointerdown',e=>{if(CST.on)cstPtDown(e);});
document.addEventListener('pointermove',e=>{if(CST.drag)cstPtMove(e);});
document.addEventListener('pointerup',e=>{if(CST.drag)cstPtUp(e);});
document.addEventListener('pointercancel',e=>{if(CST.drag)cstPtUp(e);});
/* Ctrl and the wheel zoom a studio's canvas. The listener that may cancel the wheel sits on that studio alone (its
   dialog, #cu-st or #fg-st: made once and kept, hidden while closed, where the canvas inside it is drawn anew at each
   step of a zoom), armed as the pointer comes over it, on focus and after each drawing. On the whole document, it made
   the browser wait for the game before it scrolled any page by the wheel, so every busy moment of the game stopped the
   scroll (scroll speed, 4 Dec 2026). ZWHEEL: [the studio's selector, listener] */
const ZWHEEL=[];
function zwOn(cv,fn){if(cv&&!cv._zw){cv._zw=1;cv.addEventListener('wheel',fn,{passive:false});}}
function zwArm(){for(const [sel,fn] of ZWHEEL)zwOn(document.querySelector(sel),fn);}
document.addEventListener('pointerover',e=>{const t=e.target;if(!t||!t.closest)return;for(const [sel,fn] of ZWHEEL)zwOn(t.closest(sel),fn);},{passive:true});
document.addEventListener('focusin',()=>{try{zwArm();}catch(e){}});
render=(f=>function(){const r=f.apply(this,arguments);try{zwArm();}catch(e){}return r;})(render);
ZWHEEL.push(['#cu-st',e=>{if(!CST.on||!(e.ctrlKey||e.metaKey))return;const cv=e.target.closest&&e.target.closest('#cst-cv');if(!cv)return;e.preventDefault();cstZoom(e.deltaY<0?1.15:1/1.15);}]);
document.addEventListener('keydown',e=>{
  if(!CST.on)return;const tg=e.target,typing=tg&&(/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)&&tg.type!=='range'&&tg.type!=='color'||tg.isContentEditable);
  if(e.key==='Escape'&&!(typeof RGC!=='undefined'&&RGC.open)){e.preventDefault();cstClose();return;}
  if((e.ctrlKey||e.metaKey)&&!typing){const k=e.key.toLowerCase();if(k==='z'&&!e.shiftKey){e.preventDefault();cstUndo();return;}if(k==='y'||k==='z'&&e.shiftKey){e.preventDefault();cstRedo();return;}}
  if(typing||e.ctrlKey||e.metaKey||e.altKey)return;
  const ar={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(ar&&CST.mode==='note'&&tg&&(tg.closest('#cst-stage')||tg===document.body||tg.closest('.cst-parts'))){const N=cstCur()[1].note,k=CST.sel;if(!cstHas(k,N)||CST.lock[CU_PARTS[k].ly])return;e.preventDefault();const m=e.shiftKey?5:1,q=(N.pos&&N.pos[k]||[0,0,1]).slice();q[0]=Math.max(-80,Math.min(80,q[0]+ar[0]*m));q[1]=Math.max(-50,Math.min(50,q[1]+ar[1]*m));
    cstDo(`Nudged the ${CU_PARTS[k].l.toLowerCase()}`,()=>{const D=cstNote();D.pos=Object.assign({},D.pos,{[k]:q});});cstPaint('stage');return;}
  if((e.key==='+'||e.key==='=')&&tg&&tg.closest&&tg.closest('#cu-st')){cstZoom(1.25);}else if(e.key==='-'&&tg&&tg.closest&&tg.closest('#cu-st')){cstZoom(1/1.25);}
});
const v0=el=>el.dataset.v;
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-cst]');if(!el||!S.nation)return;const a=el.dataset.cst;
  if(a==='open'){e.preventDefault();cstOpen(v0(el));return;}
  if(!CST.on)return;const N0=()=>cstNote(),k=el.dataset.k,v=el.dataset.v;
  switch(a){
    case 'close':cstClose();break;
    case 'undo':cstUndo();break;case 'redo':cstRedo();break;case 'jump':cstJump(+el.dataset.i);break;
    case 'zin':cstZoom(1.25);break;case 'zout':cstZoom(1/1.25);break;case 'z1':CST.z=1;CST.px=0;CST.py=0;cstPaint('stage');break;
    case 'split':case 'guides':case 'proof':CST[a]=!CST[a];cstPaint();break;
    case 'save':if(cuSave()){CU.d=cuDraft(S.nation);CST.hist=[];CST.fut=[];cstPaint();}break;
    case 'issue':cstIssue();break;
    case 'svg':cstExport('svg');break;case 'png':cstExport('png');break;
    case 'tab':CST.tab=v;if(v==='back')CST.split=true;cstPaint();break;case 'ctab':CST.ctab=v;cstPaint();break;
    case 'mode':CST.mode=v==='coin'?'coin':'note';CST.z=1;CST.px=0;CST.py=0;cstPaint();break;
    case 'cden':cstSet('coin.den',v,`Showed the ${v} coin`);break;
    case 'pick':CST.sel=k;cstPaint();break;
    case 'laysel':{const p=Object.keys(CU_PARTS).find(x=>CU_PARTS[x].ly===k&&cstHas(x,cstCur()[1].note));if(p)CST.sel=p;cstPaint();break;}
    case 'eye':{const op=(N0().lop||{})[k],on=op==null||op>0;cstDo(`${on?'Hid':'Showed'} the ${k} layer`,()=>{const D=N0();D.lop=Object.assign({},D.lop);if(on)D.lop[k]=0;else delete D.lop[k];});cstPaint();break;}
    case 'lock':CST.lock[k]=!CST.lock[k];cstPaint();break;
    case 'pos0':cstDo(`Put the ${CU_PARTS[CST.sel].l.toLowerCase()} back`,()=>{const D=N0();if(D.pos){D.pos=Object.assign({},D.pos);delete D.pos[CST.sel];}});cstPaint();break;
    case 'den':cstSet('note.den',v,`Showed the ${(+v).toLocaleString('en-US')}`);break;
    case 'set':{const f=el.dataset.f,[g,kk]=f.split('.');const lab={bkly:'Back layout',bkfr:'Back frame',bkvs:'Back value',bkw:'Back words',bkm:'Back motto',bk:'Back picture',bkp:'Back engraving',bkg:'Back ground',bkf:'Back symbols',irs:'Iridescent stripe',prl:'Paper',uvp:'UV picture',ptn:'patina',ton:'toning',frost:'frost',p2:'Second portrait',ds:'Sizes',win:'Window',ink:'Value ink',reg:'See-through mark',ser:'Serials',rb:'Rainbow',ring:'ring',core:'core',enm:'enamel',pv:'privy mark',mm:'mint',or:'Orientation',met:'metal',shape:'shape',fin:'finish',emb:'Emblem',rev:'other side',rim:'rim',edge:'edge',fld:'field',dk:'value in',lay:'Layout',era:'Era',por:'Vignette',emb:'Emblem',fl:'Flag',pat:'Engraving',strip:'Security strip',wm:'Watermark',tp:'Typefaces',cs:'Case',vf:'Value face',ros:'Corners',bd:'Border band'}[kk]||kk;
      const num=['bkw','bkm','bkf','tp','strip','den','yr','rb','irs','prl','ptn','ton','frost'].includes(kk);cstDo(`${g==='coin'?'Coin ':''}${lab}: ${el.textContent.trim()}`,()=>{const D=g==='coin'?(CU.d.coin=CU.d.coin||{}):N0();if(kk==='bkg')delete D.bkc;if(v===''){delete D[kk];if(kk==='bd'){delete D.bdn;delete D.bdw;}}else D[kk]=num?+v:v;});cstPaint();break;}
    case 'locked':toast('Locked. '+(el.title||''));break;
    case 'preset':cstDo('Preset: '+CU_FLAV[v].nm,()=>{const D=N0(),keep={};for(const k of ['c1','c2'])if(CST.lockc[k])keep[k]=D[k];cuPreset(v);Object.assign(CU.d.note,keep);});cstPaint();break;
    case 'bkc':cstDo(v?'Back colour':'Back colour removed',()=>{const D=N0();if(v){D.bkc=v;delete D.bkg;}else delete D.bkc;});cstPaint();break;
    case 'lockc':CST.lockc[v]=!CST.lockc[v];cstPaint();break;
    case 'ovall':{const den=cstCur()[1].note.den,src=(N0().ov||{})[den];if(src)cstDo('Copied colours to every value',()=>{const D=N0(),cs={};for(const k of ['c1','c2'])if(src[k])cs[k]=src[k];const was=D.ov||{};D.ov={};for(const d of CU_DENOMS)D.ov[d]=Object.assign({},was[d],cs);});cstPaint();break;}
    case 'pal':{const P=(S.nation.cuP||[])[+v];if(P)cstDo('Palette: '+P.nm,()=>{const D=N0();if(!CST.lockc.c1)D.c1=P.c1;if(!CST.lockc.c2)D.c2=P.c2;});cstPaint();break;}
    case 'palsave':{const N=cstCur()[1].note,L=S.nation.cuP||[],m=clone(S.nation);m.cuP=L.concat({nm:'Palette '+(L.length+1),c1:cuHex(N.c1),c2:cuHex(N.c2)}).slice(-8);commit(m);toast('Saved as Palette '+(L.length+1)+'.');cstPaint();break;}
    case 'paldel':{const m=clone(S.nation);m.cuP=(m.cuP||[]).slice(0,-1);if(!m.cuP.length)delete m.cuP;commit(m);cstPaint();break;}
    case 'sgt':cstDo('Signatures',()=>{const D=N0();let g=Array.isArray(D.sg)?D.sg.slice():[];g=g.includes(v)?g.filter(x=>x!==v):g.concat(v).slice(-2);if(g.length)D.sg=g;else delete D.sg;});cstPaint();break;
    case 'look':cstLook();break;
    case 'comm':cstCommIssue(v);break;
    case 'enter':cstEnter();break;
    case 'vote':cstVote(v);break;
    case 'one':CST.one=v==='1';cstPaint();break;
    case 'sw':cstColour(k,v);break;
    case 'harm':if(CST.lockc.c2){toast('The second colour is locked. Unlock it to try a harmony.');break;}cstColour('c2',cstHarm(CST.one&&(N0().ov||{})[cstCur()[1].note.den]&&(N0().ov||{})[cstCur()[1].note.den].c1||N0().c1||cstCur()[1].note.c1,v));break;
    case 'drop':try{new window.EyeDropper().open().then(r=>{if(r&&cuHex(r.sRGBHex))cstColour('c1',r.sRGBHex.toUpperCase());},()=>{});}catch(err){}break;
    case 'ov0':{const den=cstCur()[1].note.den;cstDo(`Series colours for the ${den}`,()=>{const D=N0();if(D.ov&&D.ov[den]){D.ov=Object.assign({},D.ov);const x=Object.assign({},D.ov[den]);delete x.c1;delete x.c2;if(Object.keys(x).length)D.ov[den]=x;else delete D.ov[den];}});cstPaint();break;}
    case 'gon':cstDo('Own guilloché',()=>{const D=N0();D.pat='seeded';if(!Array.isArray(D.gp))D.gp=[7,.6,3,.35];});cstPaint();break;
    case 'goff':cstDo('Back to an engraving',()=>{const D=N0();D.pat='guilloche';});cstPaint();break;
    case 'gshuf':{const r=rng(hash(String(S.nation.seed)+':'+Date.now()));cstDo('Shuffled the guilloché',()=>{N0().gp=[3+Math.floor(r()*13),cuR2(.2+r()*.8),1+Math.floor(r()*6),cuR2(.15+r()*.6)];});cstPaint();break;}
    case 'unrx':cstDo('Dropped the remix credit',()=>{delete N0().rx;});cstPaint();break;
    case 'ask':cstAsk();break;
  }
});
function cstColour(k,hex){
  const h=cuHex(hex);if(!h)return;const den=cstCur()[1].note.den;
  cstDo(`${k==='c1'?'Main':'Second'} colour${CST.one?' of the '+den:''}`,()=>{const D=cstNote();if(CST.one){D.ov=Object.assign({},D.ov);D.ov[den]=Object.assign({},D.ov[den],{[k]:h});}else D[k]=h;});cstPaint();
}
document.addEventListener('input',e=>{
  if(!CST.on)return;const t=e.target,k=t.dataset&&t.dataset.cstIn;
  if(k){const v=+t.value,D=()=>cstNote();
    if(k==='lop'){const L=t.dataset.k;cstDo(`Opacity of the ${L} layer`,()=>{const x=D();x.lop=Object.assign({},x.lop);if(v>=100)delete x.lop[L];else x.lop[L]=v/100;});}
    else if(k==='pos'){const P=CST.sel,q=(D().pos&&D().pos[P]||[0,0,1]).slice(),i={x:0,y:1,s:2}[t.dataset.k];if(!Number.isFinite(v))return;q[i]=i===2?Math.max(.5,Math.min(1.8,v/100)):Math.max(i?-50:-80,Math.min(i?50:80,v));cstDo(`Moved the ${CU_PARTS[P].l.toLowerCase()}`,()=>{const x=D();x.pos=Object.assign({},x.pos,{[P]:q});});}
    else if(/^g[0-3]$/.test(k)){const i=+k[1];cstDo('Guilloché '+['petals','depth','lines','weight'][i],()=>{const x=D();x.gp=(Array.isArray(x.gp)?x.gp:[7,.6,3,.35]).slice();x.gp[i]=v;});}
    else if(k==='ls')cstDo('Letter-spacing',()=>{D().ls=v;});
    else if(k==='age')cstDo('Age',()=>{const x=cstNote();if(v>0)x.age=v;else delete x.age;});
    else if(k==='wear')cstDo('Coin wear',()=>{CU.d.coin=CU.d.coin||{};if(v>0)CU.d.coin.wear=v;else delete CU.d.coin.wear;});
    else if(k==='bks')cstDo('Back picture size',()=>{const x=cstNote();if(v===1)delete x.bks;else x.bks=v;});
    else if(k==='sides')cstDo('Coin sides',()=>{CU.d.coin=CU.d.coin||{};CU.d.coin.sides=v;});
    else if(k==='dsz'||k==='dy')cstDo(k==='dsz'?'Coin device size':'Coin device height',()=>{CU.d.coin=CU.d.coin||{};CU.d.coin[k]=v;});
    else if(k==='bdn'||k==='bdw')cstDo(k==='bdn'?'Band repeats':'Band thickness',()=>{D()[k]=v;});
    const o=document.getElementById('cst-v-'+k);if(o)o.textContent=k==='ls'?v.toFixed(1):k==='dsz'||k==='bks'?Math.round(v*100)+'%':k==='age'?(v?Math.round(v*100)+'%':'New'):k==='wear'?(v?Math.round(v*100)+'%':'Mint'):String(v);
    cstPaint('stage');return;}
  const tx=t.dataset&&t.dataset.cstTxt;
  if(tx==='cev'){CST.cev=t.value;return;}
  if(tx){cstDo(tx==='mo'?'Motto':tx==='note.mt'?'Microtext':tx==='note.pre'?'Serial letters':tx==='note.bkt'?'Back caption':'Coin lettering',()=>{if(tx==='mo')CU.d.mo=t.value;else if(tx.startsWith('coin.')){CU.d.coin=CU.d.coin||{};CU.d.coin[tx.slice(5)]=t.value;}else cstNote()[tx.slice(5)]=tx==='note.pre'?t.value.toUpperCase():t.value;});cstPaint('stage');return;}
  if(t.dataset&&t.dataset.cstBkc){const h=String(t.value).toUpperCase();cstDo('Back colour',()=>{const D=cstNote();D.bkc=h;delete D.bkg;});cstPaint('stage');return;}
  const col=t.dataset&&t.dataset.cstCol;if(col&&e.type==='input'){const h=String(t.value).toUpperCase(),den=cstCur()[1].note.den;cstDo(`${col==='c1'?'Main':'Second'} colour${CST.one?' of the '+den:''}`,()=>{const D=cstNote();if(CST.one){D.ov=Object.assign({},D.ov);D.ov[den]=Object.assign({},D.ov[den],{[col]:h});}else D[col]=h;});cstPaint('stage');}
});
document.addEventListener('change',e=>{
  if(!CST.on)return;const t=e.target,s=t.dataset&&t.dataset.cstSel;if(t.dataset&&t.dataset.cstCol){cstPaint();return;}
  if(t.dataset&&t.dataset.cstFx){const L=t.dataset.cstFx,v=t.value;cstDo(`Effect on the ${L} layer`,()=>{const D=cstNote();D.fx=Object.assign({},D.fx);if(v)D.fx[L]=v;else delete D.fx[L];});cstPaint();return;}
  if(!s)return;const v=t.value;
  if(s==='see'){CST.see=cuHas(CU_SEE,v)?v:'flat';cstPaint('stage');return;}
  if(s==='remix'){if(v)cstRemix(v);return;}
  if(s==='ver'){const [op,i]=v.split(':'),V=cstN().cuV||[];
    if(op==='save')cstVerSave();
    else if(op==='load'&&V[+i])cstDo(`Opened “${V[+i].nm}”`,()=>{CU.d=cuDraft(Object.assign({},cstN(),{cur:V[+i].c}));});
    else if(op==='cmp'&&V[+i])CST.cmp=CST.cmp===+i?-1:+i;
    else if(op==='del'&&V[+i]){const nm=V[+i].nm;cstVersions(L=>L.filter((x,j)=>j!==+i));if(CST.cmp===+i)CST.cmp=-1;toast(`“${nm}” is deleted.`);}
    cstPaint();}
});


/* ── the Flag Studio: the flag designer on one screen, over the Customise page ──
   It edits the same draft as the Customise designer (S.czFlag, scope 'c'); Save flies it the same way (czFlagSave).
   Layers and an inspector on the left, the flag on its pole in the middle, tabs on the right, and the flag in use and
   its variants along the bottom. Styled with the Note Studio's classes. */
const FSV_MAX=6;
const FS={on:false,sel:'emb',hist:[],fut:[],tab:'style',see:'pole',guides:true,check:true,lock:{},cmp:-1,drag:null,opener:null,locks:{p:false,c:false,e:false},
  /* round four: several layers picked at once (multi, layer keys), the copied layers and style, the zoom, picking a
     colour off the flag (drop), the phone's More menu, the shortcuts sheet (keys), the guide's step (-1 off), the
     nearest look-alike and a nation's flag to compare with (cmpN), the colour last picked off the flag (pickC) */
  multi:new Set(),clip:null,styl:null,zoom:1,drop:false,more:false,keys:false,guide:-1,alike:null,cmpN:null,pickC:'',pan:null};
const FS_SEE={pole:'On a pole',building:'On a building',map:'On the map',pin:'As a lapel pin',ship:'On a ship',tiny:'At 16 pixels'};
const FS_PR={'':'2 : 3',r35:'3 : 5',r12:'1 : 2',r11:'Square',swt:'Swallowtail',pen:'Pennant'};
/* starting points from the world's flag traditions */
const FS_TRAD={
  nordic:{nm:'Nordic cross',f:{p:'cross',c:['#C8102E','#FFFFFF','#C8102E'],e:'none'}},
  tricol:{nm:'Tricolour',f:{p:'tri-v',c:['#152450','#FFFFFF','#C8102E'],e:'none'}},
  panaf:{nm:'Pan-African',f:{p:'tri-h',c:['#1B7F3B','#F2C230','#C8102E'],e:'star',ec:'#111111'}},
  pacific:{nm:'Pacific stars',f:{p:'plain',c:['#152450','#FFFFFF','#C8102E'],e:'star',ec:'#FFFFFF',ea:'cons',ek:5,cn:'#C8102E',ce:'star',ck:1,ca:'one'}},
  arab:{nm:'Arab',f:{p:'chevron',c:['#111111','#FFFFFF','#C8102E'],e:'none'}},
  union:{nm:'Stars and canton',f:{p:'stripes',c:['#C8102E','#FFFFFF','#152450'],e:'none',cn:'#152450',ce:'star',ck:12,ca:'ring',cec:'#FFFFFF'}},
  pennant:{nm:'Pennant',f:{p:'bi-h',c:['#0F6E67','#F2C230','#FFFFFF'],e:'none',pr:'pen'}},
  sun:{nm:'Rising sun',f:{p:'plain',c:['#FFFFFF','#C8102E','#152450'],e:'disc',ec:'#C8102E'}}};
const fsN=()=>S.nation;
function fsDraft(){const n=fsN();if(!n)return null;if(!S.czFlag){S.czFlag=clone(n.flag);S.czFlagBase=JSON.stringify(n.flag);}return S.czFlag;}
/* a flag as drafts are measured against it: in its fixed key order with defaults left out (fgCanon), so two equal flags
   are equal however they were stored; noArm leaves out the copy of the arms, which follows the Arms Studio by itself */
function fgKey(f,noArm){const g=fgCanon(clone(f&&typeof f==='object'?f:{}));if(noArm)delete g.arm;return JSON.stringify(g);}
/* a draft counts only while the flag it started from still flies (VIT-XAQ9R, 15 December 2026). When the flag changes
   elsewhere (saved in another tab or on another device, a preset), a draft from before, untouched or not, gives way to
   the flag as it flies: the Studio used to open on the older design, and kept it on the device as a draft of the new
   flag, so it came back at every opening. Not while the Studio is open, whose draft is being worked on, nor for an
   alliance's banner. A draft kept carries the nation's arms as they are now. */
function czFlagFollow(){
  const n=S.nation;if(!n||fsAl||fsPv||FS.on||!S.czFlag)return;
  let b=null;try{b=S.czFlagBase?JSON.parse(S.czFlagBase):null;}catch(e){}
  if(!b||fgKey(b,1)!==fgKey(n.flag,1)){S.czFlag=null;S.czFlagBase=null;return;}
  if(S.czFlag.ar&&typeof czCleanArms==='function'){const a=czCleanArms((n.cz&&n.cz.a)||czDefaultArms(n,1));if(a)S.czFlag.arm=a;}
  S.czFlagBase=JSON.stringify(n.flag);
}
function fsDo(label,f){const now=Date.now(),last=FS.hist[FS.hist.length-1],snap=JSON.stringify(S.czFlag);if(!(last&&last.l===label&&now-last.t<900))FS.hist.push({l:label,d:snap,t:now});else last.t=now;if(FS.hist.length>80)FS.hist.shift();FS.fut=[];f(S.czFlag);fgCanon(S.czFlag);}
function fsUndo(){const h=FS.hist.pop();if(!h)return;FS.fut.push({l:h.l,d:JSON.stringify(S.czFlag)});S.czFlag=JSON.parse(h.d);fsPaint();}
function fsRedo(){const h=FS.fut.pop();if(!h)return;FS.hist.push({l:h.l,d:JSON.stringify(S.czFlag),t:0});S.czFlag=JSON.parse(h.d);fsPaint();}
function fsOpen(){
  const n=fsN();if(!n)return;czFlagFollow();fsDraft();Object.assign(FS,{on:true,hist:[],fut:[],cmp:-1,opener:document.activeElement,multi:new Set(),drop:false,keys:false,more:false,cmpN:null,alike:null,pickC:'',zoom:1,pan:null});FSA.key='';
  let el=document.getElementById('fg-st');if(!el){el=document.createElement('div');el.id='fg-st';el.className='cst fst';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Flag Studio');document.body.appendChild(el);}
  el.hidden=false;document.documentElement.classList.add('cst-on');fsPaint();requestAnimationFrame(()=>{const b=document.getElementById('fs-close');if(b)b.focus({preventScroll:true});});
}
function fsClose(){FS.on=false;const el=document.getElementById('fg-st');if(el){el.hidden=true;el.innerHTML='';}FSR.key='';FSR.by=null;if(fsAl){S.czFlag=fsAl.stash.f;S.czFlagBase=fsAl.stash.b;fsAl=null;}if(fsPv){S.czFlag=fsPv.stash.f;S.czFlagBase=fsPv.stash.b;fsPv=null;}document.documentElement.classList.remove('cst-on');render();const o=FS.opener;if(o&&o.isConnected)o.focus({preventScroll:true});}
const fsLay=()=>!!fsAl||!!(S.nation&&pgAvailable(S.nation,'charter'));
/* an emblem the designer may use: held by the nation, or open at the alliance's level for its banner */
const fsEmbOk=e=>fsAl?alEmbOk(e,fsAl.lv):(!czU(e)||fgHeld(e));
/* a tile locked until the alliance reaches a level */
const fsAlLk=(inner,nm,lv)=>`<span class="tile cz-tl" role="img" aria-label="${esc(nm)}, locked. Opens at alliance level ${lv}" title="${esc(nm)}: opens at alliance level ${lv}">${inner}${CZ_LOCK}</span>`;
/* ── where things are (flag units, 300 × 200) ── */
/* the emblem's anchor (x, y, where dragging moves it from) and the box round everything it draws (x0, y0, x1, y1):
   one charge, an arrangement, a ring or the arms (round four: the box used to be one charge wide, whatever was drawn) */
const fsEmbOn=f=>f.e!=='none'||!!(f.ar&&f.arm);
function fsEmbBox(f){
  const g={};flagSVG(f,'',{geo:g});let x=g.x,y=g.y,r=g.r,P=null;
  if(f.ar&&f.arm){const h=(f.ar==='full'?112:96)*g.sc,w=h*(f.ar==='full'?1.1:.84);x=g.ex;y=g.ey;return {x,y,r:Math.max(w,h)/2,x0:x-w/2,y0:y-h/2,x1:x+w/2,y1:y+h/2};}
  if(f.ea)P=fgArrangePts(f,g.ex,g.ey,g.sc);
  else if(f.es||g.ff.ep||f.en||f.eo){const E=fgEmbsPts(g.ff,g.p,g.e,g.ex,g.ey,g.sc);P=E.pts;x=E.x;y=E.y;if(f.eo>1&&E.fr){const F=E.fr;P=P.concat(F[0]==='p'?[[F[1],F[2]-F[4],0],[F[1],F[2]+F[4],0],[F[1]-F[3],F[2],0],[F[1]+F[3],F[2],0]]:[[F[1]-F[3],F[2],0],[F[1]+F[3],F[2],0],[F[1],F[2]-F[3],0],[F[1],F[2]+F[3],0]]);}}
  if(!P||!P.length)return {x,y,r,x0:x-r,y0:y-r,x1:x+r,y1:y+r};
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [px,py,k] of P){x0=Math.min(x0,px-k);y0=Math.min(y0,py-k);x1=Math.max(x1,px+k);y1=Math.max(y1,py+k);}
  if(f.ea==='scat'){x=g.ex;y=g.ey;}
  return {x,y,r,x0:Math.max(-20,x0),y0:Math.max(-20,y0),x1:Math.min(320,x1),y1:Math.min(220,y1)};
}
function fsLayBox(l){return {x:l.x*3,y:l.y*2,w:l.w*3,h:l.h*2};}
/* ── the vexillology check ── */
function fsCheck(f){
  const out=[],cols=fsColours(f);
  out.push(cols.length<=4?{ok:1,t:`${cols.length} colour${cols.length===1?'':'s'}: easy to remember`}:{t:`${cols.length} colours: good flags use three or four`,fx:'merge',fl:'Merge the two closest'});
  const ctr=fsCtr;
  if((PATTERNS[f.p]||[])[1]>=2&&!(f.sn>=2)&&!f.q4&&ctr(f.c[0],f.c[1])<1.5)out.push({t:'The first two colours are too alike to tell apart',fx:'contrast',fl:'Set them apart'});
  if(fsEmbLost(f))out.push({t:'The emblem barely shows on the field',fx:'emb',fl:'A colour that shows'});
  const lt=h=>fsLum(h)>.55;if(lt(f.c[0])&&lt(f.c[1])&&f.c[0]!==f.c[1])out.push({t:'Light beside light: the rule of tincture puts a dark colour between',fx:'tinct',fl:'Darken the second'});
  const parts=(f.layers||[]).filter(l=>!l.hd&&!['stripe','tri','corner','border','cross','saltire','chevron','rays'].includes(l.k)).length+(f.cn?1:0)+(f.bd?1:0)+(f.e!=='none'?1:0);out.push(parts<=4?{ok:1,t:'Simple enough to draw from memory'}:{t:'Many parts: simpler flags are easier to remember'});
  if(f.tx)out.push({t:'Words are hard to read from afar',fx:'words',fl:'Remove them'});
  const tiny=f.e!=='none'&&(f.es==='s'||(f.esc||1)<.6||(f.ea&&(f.ek||6)>12));out.push(tiny?{t:'The emblem is lost at 16 pixels',fx:'tiny',fl:'Make it bigger'}:{ok:1,t:'Reads at 16 pixels'});
  const A=FS.alike;if(A&&A.k===fsAlikeKey(f))out.push({t:`Looks a lot like the flag of ${A.nm}`,fx:'alike',fl:FS.cmpN&&FS.cmpN.id===A.id?'Stop comparing':'Compare'});
  if(!fsAl&&!fsPv&&fsMeanAsk(true))out.push({t:'Nobody knows yet what your colours stand for',fx:'mean',fl:'Say what they mean'});
  return out;
}
/* ── the flag in the world, and its variants ── */
/* one variant of a flag as an SVG: the naval ensign, the war flag or the leader's standard (the civil ensign is the flag
   itself); the Studio shows all four, and the map flies them (Flag Studio, round five) */
function fgVariantSVG(f,n,k){
  if(k==='naval')return `<svg viewBox="0 0 300 200"><rect width="300" height="200" fill="#F4F4F0"/><svg width="140" height="100" viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice">${flagSVG(f,'').replace(/^<svg[^>]*>|<\/svg>$/g,'')}</svg><path d="M140 100H300M150 0V200" stroke="${f.c[0]}" stroke-width="10" opacity=".85"/></svg>`;
  if(k==='war')return flagSVG(Object.assign({},f,{pr:'swt',bd:f.bd||'edge'}),'');
  if(k==='std')return `<svg viewBox="0 0 200 200"><rect width="200" height="200" fill="${f.c[2]}"/><rect x="8" y="8" width="184" height="184" fill="none" stroke="${safeColor(f.ec,'#F2C230')}" stroke-width="5"/>${(()=>{const A=cuArmsOf(n);return A?cuNest(czArmsSVG(A),62,48,76,92):emblemSVG(f.e==='none'?'star':f.e,100,100,52,safeColor(f.ec,'#F2C230'));})()}</svg>`;
  return flagSVG(f,'');
}
function fsVariants(f,n){const v=k=>fgVariantSVG(f,n,k);
  return [['civil','Civil ensign','Flown by citizens and merchant ships: the national flag itself.',v('civil')],['naval','Naval ensign','The navy’s: the flag in the canton of a white ensign, crossed in the field colour. It flies over your Harbours on the map, and on your ships.',v('naval')],['war','War flag','The army’s: the flag as a swallowtail, edged. It flies over your capital on the map while you are at war, at your sieges and on land you have just taken.',v('war')],['std','Leader’s standard','Flown where the leader is: the arms on the third colour, square. It flies over your capital on the map while you are online.',v('std')]];}
function fsUses(f){const b=flagSVG(f,'').replace(/^<svg[^>]*>|<\/svg>$/g,''),vb=(flagSVG(f,'').match(/viewBox="([^"]+)"/)||[0,'0 0 300 200'])[1],sub=(x,y,w,h)=>`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${vb}" preserveAspectRatio="xMidYMid slice">${b}</svg>`;
  return {pole:`<svg viewBox="0 0 120 100"><rect x="6" y="2" width="3" height="98" fill="#8A8F94"/><circle cx="7.5" cy="2.5" r="2.5" fill="#C9961A"/>${sub(9,4,66,44)}</svg>`,
    building:`<svg viewBox="0 0 120 100"><rect width="120" height="100" fill="#D9CDB8"/><path d="M10 100V40H110V100" fill="#C7B89D"/>${[20,40,60,80,100].map(x=>`<rect x="${x-6}" y="52" width="12" height="20" fill="#5A6B73"/>`).join('')}<path d="M30 20L60 6L90 20Z" fill="#B3A386"/><rect x="58" y="0" width="2" height="22" fill="#666"/>${sub(60,1,26,17)}</svg>`,
    map:`<svg viewBox="0 0 120 100"><rect width="120" height="100" fill="#B3CFD8"/><path d="M14 84L26 30L58 14L96 30L108 76L60 92Z" fill="${f.c[0]}" opacity=".5"/><rect x="58" y="36" width="1.5" height="18" fill="#333"/>${sub(59.5,36,16,11)}</svg>`,
    pin:`<svg viewBox="0 0 120 100"><circle cx="60" cy="50" r="40" fill="#C9961A"/><circle cx="60" cy="50" r="35" fill="#E8C766"/><clipPath id="fsp"><circle cx="60" cy="50" r="31"/></clipPath><g clip-path="url(#fsp)">${sub(22,24,76,52)}</g></svg>`,
    ship:`<svg viewBox="0 0 120 100"><rect width="120" height="100" fill="#CFE3EA"/><path d="M0 80Q30 74 60 80T120 80V100H0Z" fill="#6B93A3"/><path d="M14 72H96L86 84H24Z" fill="#3B3F45"/><rect x="88" y="34" width="2" height="40" fill="#333"/>${sub(90,34,24,16)}</svg>`,
    tiny:`<svg viewBox="0 0 120 100"><rect width="120" height="100" fill="#F4F4F0"/><g transform="translate(48 42)">${sub(0,0,24,16)}</g><text x="60" y="80" text-anchor="middle" font-size="9" fill="#555">16 × 11 px</text></svg>`};}
/* ── painting ── */
function fsBar(n,f){
  const b=(k,l,on,t,v)=>`<button type="button" class="cst-b${on?' on':''}" data-fst="${k}"${v!=null?` data-v="${esc(String(v))}"`:''}${on!=null?` aria-pressed="${!!on}"`:''}${t?` title="${esc(t)}"`:''}>${l}</button>`,V=Array.isArray(n.fgV)?n.fgV:[],rem=fsRemixList();
  /* on a phone (max 600 px) Undo/Redo and Discard/Save sit in a bar at the foot of the screen and the rest folds
     behind More, so the flag comes first */
  return `<div class="cst-bar fs-bar"><h2 class="cst-h">Flag Studio${fsAl?` <span class="fs-alh">· the banner of ${esc(fsAl.name)}</span>`:fsPv?` <span class="fs-alh">· the flag of ${esc(fsPv.name)}</span>`:''}</h2>${fsAl?'':prvFsWhose()}
  <div class="cst-g fs-ess">${b('undo','↶ Undo',null,'Undo (Ctrl+Z)').replace('<button',FS.hist.length?'<button':'<button disabled')}${b('redo','↷ Redo',null,'Redo (Ctrl+Y)').replace('<button',FS.fut.length?'<button':'<button disabled')}</div>
  <button type="button" class="cst-b fs-morebtn" data-fst="more" aria-expanded="${FS.more}" aria-controls="fs-more">${FS.more?'Less ▴':'More ▾'}</button>
  <div class="fs-more${FS.more?' on':''}" id="fs-more">
  <div class="cst-g">${b('guides','Guides',FS.guides)}${b('check','Vexillology check',FS.check)}</div>
  <label class="cst-g cst-sel"><span>See it</span><select data-fst-sel="see">${Object.entries(FS_SEE).map(([k,l])=>`<option value="${k}"${FS.see===k?' selected':''}>${l}</option>`).join('')}</select></label>
  <span class="cst-sp"></span>
  <div class="cst-g">${fsAl||fsPv?'':`${b('tab','Versions'+(V.length?` (${V.length})`:''),null,'Saved versions, and the flags flown before','hist')}
  <label class="cst-sel"><span class="u-sr">Remix</span><select data-fst-sel="remix"${rem.length?'':' disabled'}><option value="">${rem.length?'Remix a neighbour’s flag…':'No flags to remix yet'}</option>${rem.map(x=>`<option value="${esc(x.id)}">${esc(x.n.name)}</option>`).join('')}</select></label>`}${b('surprise','🎲 Surprise me',null,fsAl?'A new banner; locked parts stay':'A new flag from your nation’s seed; locked parts stay')}${fsAl||fsPv?'':b('guide','✦ Guide me',FS.guide>=0,'Design a flag in five steps')}</div>
  <div class="cst-g">${b('svg','Export SVG')}${b('png','PNG')}${b('keys','⌨ Keys',FS.keys,'Keyboard shortcuts (?)')}</div>
  </div>
  <div class="cst-g fs-save"><button type="button" class="cst-b" data-fst="discard"${czFlagDirty()?'':' disabled'}>Discard</button><button type="button" class="cst-b cst-pri" id="c-flag-save" data-fst="save">${fsAl?'Save banner':'Save flag'}</button></div><button type="button" class="cst-b" id="fs-close" data-fst="close" aria-label="Close the Flag Studio">✕</button></div>`;
}
function fsLeft(n,f){
  fsSelFix(f);
  const L=f.layers||[],lay=fsLay(),M=FS.multi,on=k=>FS.sel===k||M.has(k),row=(k,nm,on1,extra,first,g)=>`<div class="cst-lay${on(k)?' sel':''}${first&&!on1?' fs-hid':''}">${first||`<button type="button" class="cst-ic" data-fst="tog" data-k="${k}" aria-pressed="${!!on1}" aria-label="${on1?'Remove':'Add'} the ${esc(nm)}">${on1?'◉':'○'}</button>`}<button type="button" class="cst-lnm" data-fst="pick" data-k="${k}"${/^l\d/.test(k)?' title="Shift-click to pick several"':''}>${esc(nm)}${g?`<span class="fs-gb" title="Group ${g}">G${g}</span>`:''}</button>${extra||'<span></span><span></span>'}<button type="button" class="cst-ic" data-fst="lock" data-k="${k}" aria-pressed="${!!FS.lock[k]}" aria-label="${FS.lock[k]?'Unlock':'Lock'} the ${esc(nm)}">${FS.lock[k]?'🔒':'🔓'}</button></div>`;
  const rows=L.map((l,i)=>row('l'+i,fglName(l)+' '+(i+1),!l.hd,`<input type="range" min="10" max="100" value="${Math.round((l.o||1)*100)}" data-fst-in="lo" data-k="${i}" aria-label="Opacity of layer ${i+1}"><span class="fs-ud"><button type="button" class="cst-ic" data-fst="down" data-k="${i}" aria-label="Move layer ${i+1} forward"${i<L.length-1?'':' disabled'}>↑</button><button type="button" class="cst-ic" data-fst="up" data-k="${i}" aria-label="Move layer ${i+1} back"${i?'':' disabled'}>↓</button></span>`,`<button type="button" class="cst-ic" data-fst="hide" data-k="${i}" aria-pressed="${!l.hd}" aria-label="${l.hd?'Show':'Hide'} layer ${i+1}" title="${l.hd?'Show':'Hide'}">${l.hd?'◌':'👁'}</button>`,l.g)).reverse().join('')
    +row('emb',f.e==='none'?'Emblem (none)':'Emblem · '+(EMBLEMS[f.e]||''),f.e!=='none')+row('cn','Canton',!!f.cn)+row('bd','Border',!!f.bd)+`<div class="cst-lay"><span></span><span>Field · ${esc((PATTERNS[f.p]||[''])[0])}</span><span></span><span></span><span></span></div>`;
  const sel=FS.sel,li=fsLI(sel),l=L[li],ml=fsSelIdx(f);let insp='';
  if(ml.length>=2)insp=fsMultiInsp(f,ml);
  else if(sel==='emb'){const B=fsEmbBox(f);insp=`<div class="cst-grid">${fsNum('ex','Across %',Math.round(B.x/3),0,100)}${fsNum('ey','Down %',Math.round(B.y/2),0,100)}${fsNum('esc','Size %',Math.round((f.esc||1)*100),40,250,5)}</div><button type="button" class="cst-b cst-out" data-fst="emb0">Back to its usual place</button>${f.ea||f.en>1?'<p class="hint">The box holds every charge of the arrangement.</p>':''}`;}
  else if(sel==='cn'&&f.cn)insp=fsCantonInsp(f);
  else if(l){insp=`<div class="cst-grid">${fsNum('lx','Across %',l.x,0,100)}${fsNum('ly','Down %',l.y,0,100)}${fsNum('lw','Width %',l.w,2,150)}${fsNum('lh','Height %',l.h,2,150)}${fsNum('lr','Turn °',l.r,-180,180,5)}</div>
    <div class="cst-grid">${l.k==='img'?`<span>Picture</span><div class="cst-seg" role="group" aria-label="How the picture sits in its box"><button type="button" class="cst-b cst-out${l.sl?' on':''}" id="fs-up-fill" data-fst="upsl" data-v="1" aria-pressed="${!!l.sl}">Fill the box</button><button type="button" class="cst-b cst-out${l.sl?'':' on'}" id="fs-up-fit" data-fst="upsl" data-v="0" aria-pressed="${!l.sl}">Fit inside</button></div>`:`<label for="fs-l-c">Colour</label><input type="color" id="fs-l-c" data-fst-lc="1" value="${safeColor(l.c,'#F2C230').toLowerCase()}">`}
    ${l.k==='emblem'?`<label for="fs-l-e">Emblem</label><select id="fs-l-e" data-fst-le="1">${Object.keys(EMBLEMS).filter(e=>e!=='none'&&(fsEmbOk(e)||l.e===e)).map(e=>`<option value="${e}"${l.e===e?' selected':''}>${esc(EMBLEMS[e])}</option>`).join('')}</select>`:''}
    ${FGL_LINE[l.k]?fsNum('lb','Line',l.b,1,FGL_LINE[l.k][1]):''}${FGL_PTS[l.k]?fsNum('ln',l.k==='rays'?'Rays':'Points',l.n,FGL_PTS[l.k][1],FGL_PTS[l.k][2]):''}</div>
    <div class="cst-seg"><button type="button" class="cst-b cst-out" id="fs-front" data-fst="front"${li===L.length-1?' disabled':''}>To the front</button><button type="button" class="cst-b cst-out" id="fs-back" data-fst="back"${li===0?' disabled':''}>To the back</button><button type="button" class="cst-b cst-out" id="fs-fx" data-fst="flipx" aria-pressed="${!!l.fx}">Flip ↔</button><button type="button" class="cst-b cst-out" id="fs-fy" data-fst="flipy" aria-pressed="${!!l.fy}">Flip ↕</button></div>
    <div class="cst-seg"><button type="button" class="cst-b cst-out" id="fs-dup" data-fst="dup"${L.length>=FGL_MAX?' disabled':''}>Duplicate</button><button type="button" class="cst-b cst-out" id="fs-alx" data-fst="alx">Centre across</button><button type="button" class="cst-b cst-out" id="fs-aly" data-fst="aly">Centre down</button></div>
    <div class="cst-seg"><button type="button" class="cst-b cst-out" data-fst="mirror">Mirror</button><button type="button" class="cst-b cst-out" data-fst="rot4">Rotate × 4</button><button type="button" class="cst-b cst-out" data-fst="repeat">Repeat</button><button type="button" class="cst-b cst-out" data-fst="ldel">Delete</button></div>
    ${fsClipRow(f)}${l.g?`<p class="hint">In group ${l.g}: picking one picks them all. <button type="button" class="linkish small" data-fst="ungroup">Ungroup</button></p>`:''}`;}
  else insp='<p class="hint">Pick the emblem, the canton or a layer to place it exactly.</p>';
  const fu=lay?fgFused(f):[],FU={field:'the field',canton:'the canton',border:'the border',emblem:'the emblem'};
  return `<div class="cst-ph">Parts and layers <span class="fs-opt" title="Extra layers">${L.length} / ${FGL_MAX} extra</span></div>${fu.length?`<div class="cst-insp fs-split"><button type="button" class="cst-b cst-pri" id="fs-split" data-fst="split">⧉ Separate into layers</button><p class="hint">${cap1(list(fu.map(x=>FU[x])))} ${fu.length===1?'is':'are'} part of the base. Separate ${fu.length===1?'it':'them'} to move, turn, recolour and reorder each part on its own.</p></div>`:''}<div class="cst-lays">${rows}</div>
  ${lay?`<div class="cst-insp"><div class="cst-seg">${FGL_ADDS.map(k=>[k,FGL_KINDS[k]]).map(([k,v])=>`<button type="button" class="cst-b cst-out" data-fst="add" data-v="${k}"${L.length>=FGL_MAX?' disabled':''}>+ ${esc(v)}</button>`).join('')}</div></div>`:'<p class="hint" style="padding:0 10px">Extra layers open with the Founding Charter.</p>'}
  <div class="cst-ph">Inspector</div><div class="cst-insp">${insp}<p class="hint">Drag the emblem or a layer on the flag; the corner square resizes it and the round handle turns it. Shift-click picks several layers to move, line up or group. It snaps to the centre, the thirds, the canton, the edges and the other layers (hold Alt to place freely); arrow keys nudge it (Shift for 5). Press ? for every shortcut.</p></div>`;
}
/* ── several layers at once (round four) ── */
const fsLI=k=>/^l\d+$/.test(k||'')?+k.slice(1):-1;
/* the layers picked: the several, or the one */
function fsSelIdx(f){const L=f.layers||[];const m=[...FS.multi].map(fsLI).filter(i=>i>=0&&L[i]).sort((a,b)=>a-b);if(m.length>=2)return m;const i=fsLI(FS.sel);return i>=0&&L[i]?[i]:[];}
function fsSelFix(f){const L=f.layers||[];for(const k of [...FS.multi])if(!L[fsLI(k)])FS.multi.delete(k);if(FS.multi.size<2)FS.multi.clear();if(/^l\d+$/.test(FS.sel)&&!L[fsLI(FS.sel)])FS.sel='emb';}
/* a click on a layer picks it (and the rest of its group); with Shift, Ctrl or Cmd it joins or leaves the several */
function fsPickLayer(i,add){
  const L=S.czFlag.layers||[],l=L[i],k='l'+i;if(!l)return;
  if(add){if(!FS.multi.size&&fsLI(FS.sel)>=0&&FS.sel!==k)FS.multi.add(FS.sel);
    if(FS.multi.has(k)){FS.multi.delete(k);if(FS.sel===k)FS.sel=[...FS.multi][0]||'emb';}else{FS.multi.add(k);FS.sel=k;}
    if(FS.multi.size===1){FS.sel=[...FS.multi][0];FS.multi.clear();}return;}
  FS.sel=k;FS.multi.clear();if(l.g)L.forEach((x,j)=>{if(x.g===l.g)FS.multi.add('l'+j);});if(FS.multi.size<2)FS.multi.clear();
}
function fsMultiInsp(f,ml){
  const L=f.layers,gs=new Set(ml.map(i=>L[i].g||0)),one=gs.size===1&&!gs.has(0)&&L.filter(x=>x.g===[...gs][0]).length===ml.length,any=ml.some(i=>L[i].g);
  const B=(a,v,l,dis,id)=>`<button type="button" class="cst-b cst-out"${id?` id="${id}"`:''} data-fst="${a}"${v?` data-v="${v}"`:''}${dis?' disabled':''}>${l}</button>`;
  return `<p class="fs-mh"><b>${ml.length} layers</b> picked${one?', one group':''}.</p>
  <div class="cst-seg">${B('group','','Group',one,'fs-grp')}${B('ungroup','','Ungroup',!any,'fs-ungrp')}</div>
  <div class="cst-seg" role="group" aria-label="Line them up">${B('mal','l','Left edges',0,'fs-mal-l')}${B('mal','cx','Centres across',0,'fs-mal-cx')}${B('mal','r','Right edges',0,'fs-mal-r')}${B('mal','t','Tops',0,'fs-mal-t')}${B('mal','cy','Centres down',0,'fs-mal-cy')}${B('mal','b','Bottoms',0,'fs-mal-b')}</div>
  <div class="cst-seg">${B('dist','x','Space evenly across',ml.length<3,'fs-dist-x')}${B('dist','y','Space evenly down',ml.length<3,'fs-dist-y')}</div>
  <div class="cst-grid"><label for="fs-m-c">Colour of them all</label><input type="color" id="fs-m-c" data-fst-mc="1" value="${safeColor(L[ml[0]].c,'#F2C230').toLowerCase()}"></div>
  ${fsClipRow(f)}<div class="cst-seg">${B('mdel','','Delete them',0,'fs-mdel')}</div>`;
}
function fsClipRow(f){return `<div class="cst-seg" role="group" aria-label="Copy and paste"><button type="button" class="cst-b cst-out" id="fs-copy" data-fst="copy" title="Ctrl+C">Copy</button><button type="button" class="cst-b cst-out" id="fs-paste" data-fst="paste" title="Ctrl+V"${FS.clip&&FS.clip.length?'':' disabled'}>Paste</button><button type="button" class="cst-b cst-out" id="fs-cstyle" data-fst="cstyle" title="Its colour, see-through and line">Copy style</button><button type="button" class="cst-b cst-out" id="fs-pstyle" data-fst="pstyle"${FS.styl?'':' disabled'}>Paste style</button></div>`;}
/* the canton in the inspector: its colour, shape and corner (its charges stay on the Style tab) */
const FS_CS=[['','Usual'],['q','Quarter'],['sq','Square'],['sm','Small'],['h','Full height']];
function fsCantonInsp(f){return `<div class="cst-grid"><label for="fs-i-cn">Colour</label><input type="color" id="fs-i-cn" data-fst-col="cn" value="${safeColor(f.cn,'#152450').toLowerCase()}"></div>${fsSeg('Shape','cs',FS_CS,f.cs||'')}${fsSeg('Stands','cp',[['','At the hoist'],['fly','At the fly'],['both','At both corners']],f.cp||'')}<p class="hint">Its charges are on the Style tab.</p>`;}
const fsNum=(k,l,v,min,max,step)=>`<label for="fs-i-${k}">${l}</label><input type="number" id="fs-i-${k}" data-fst-in="${k}" value="${v}" min="${min}" max="${max}" step="${step||1}">`;
function fsOverlay(f){
  let o='';const vb=(flagSVG(f,'').match(/viewBox="([^"]+)"/)||[0,'0 0 300 200'])[1],[CW,CH]=fgCantonWH(f),M=FS.multi,one=M.size<2;
  if(FS.guides)o+=`<path d="M150 0V200M0 100H300" class="cst-mid"/><rect x="0" y="0" width="${CW}" height="${CH}" class="cst-safe" opacity=".6"/><path d="M75 0V200" class="cst-mid" opacity=".5"/>`;
  const box=B=>`x="${cuR2(B.x0)}" y="${cuR2(B.y0)}" width="${cuR2(B.x1-B.x0)}" height="${cuR2(B.y1-B.y0)}"`;
  if(fsEmbOn(f)){const B=fsEmbBox(f);o+=`<rect ${box(B)} class="cst-hit${FS.lock.emb?' lk':''}" data-fpart="emb"><title>Emblem</title></rect>`;}
  (f.layers||[]).forEach((l,i)=>{if(l.hd)return;const B=fsLayBox(l);o+=`<g transform="translate(${B.x} ${B.y}) rotate(${l.r})"><rect x="${-B.w/2}" y="${-B.h/2}" width="${B.w}" height="${B.h}" class="cst-hit${FS.lock['l'+i]?' lk':''}" data-fpart="l${i}"><title>${esc(fglName(l))} ${i+1}</title></rect></g>`;});
  const sel=FS.sel;
  if(!one)for(const k of M){const l=(f.layers||[])[fsLI(k)];if(!l)continue;const B=fsLayBox(l);o+=`<g transform="translate(${B.x} ${B.y}) rotate(${l.r})"><rect x="${-B.w/2}" y="${-B.h/2}" width="${B.w}" height="${B.h}" class="cst-selb"/></g>`;}
  else if(sel==='emb'&&fsEmbOn(f)){const B=fsEmbBox(f);o+=`<rect ${box(B)} class="cst-selb"/><rect x="${cuR2(B.x1-3)}" y="${cuR2(B.y1-3)}" width="6" height="6" class="cst-hd" data-fh="1"/>`;}
  else if(/^l\d+$/.test(sel)&&f.layers&&f.layers[+sel.slice(1)]){const l=f.layers[+sel.slice(1)],B=fsLayBox(l);o+=`<g transform="translate(${B.x} ${B.y}) rotate(${l.r})"><rect x="${-B.w/2}" y="${-B.h/2}" width="${B.w}" height="${B.h}" class="cst-selb"/><rect x="${B.w/2-3}" y="${B.h/2-3}" width="6" height="6" class="cst-hd" data-fh="1"/><path d="M0 ${-B.h/2}V${-B.h/2-10}" class="cst-selb"/><circle cy="${-B.h/2-13}" r="4" class="cst-hd fs-rot" data-frot="1"><title>Turn</title></circle></g>`;}
  const sn=FS.snap||{};if(sn.x!=null)o+=`<path d="M${sn.x} 0V200" class="cst-snap"/>`;if(sn.y!=null)o+=`<path d="M0 ${sn.y}H300" class="cst-snap"/>`;
  return `<svg class="cst-ov" viewBox="${vb}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${o}</svg>`;
}
function fsStage(n,f){
  const U=fsUses(f),chk=FS.check?fsCheck(f):[],V=Array.isArray(n.fgV)?n.fgV:[],cv=FS.cmp>=0&&V[FS.cmp]?{nm:V[FS.cmp].nm,f:V[FS.cmp].f}:FS.cmpN,z=FS.zoom||1,pole=FS.see==='pole';
  const main=pole?`<div class="fs-flagrow"${z>1?` style="width:calc(var(--fw) * ${z})"`:''}><div class="fs-pole" aria-hidden="true"></div><div class="cst-pap fs-flag" data-pr="${esc(f.pr||'')}">${flagSVG(f,'Your flag')}${fsOverlay(f)}</div></div>`:`<div class="fs-see">${U[FS.see]||''}</div>`;
  return `<div class="cst-cv${z>1&&pole?' fs-zoomed':''}${FS.drop?' fs-dropping':''}" id="fs-cv" tabindex="0" aria-label="The flag: arrow keys move the chosen part; hold Shift for larger steps">${main}${cv?`<figure class="cst-fig fs-cmp"><div class="cst-pap fs-flag">${flagSVG(flagNorm(cv.f,n),'')}</div><figcaption>“${esc(cv.nm)}”</figcaption></figure>`:''}</div>
  ${chk.length?`<ul class="cst-proof" aria-label="Vexillology check">${chk.map(p=>`<li class="${p.ok?'ok':'w'}">${p.ok?'✓':'!'} ${esc(p.t)}${p.fx?` <button type="button" class="fs-fix" data-fst="fix" data-v="${esc(p.fx)}">${esc(p.fl||'Fix it')}</button>`:''}</li>`).join('')}</ul>`:''}
  ${pole?`<div class="fs-tools" role="group" aria-label="View"><button type="button" class="cst-b" id="fs-zout" data-fst="zout" aria-label="Zoom out"${z<=1?' disabled':''}>−</button><button type="button" class="cst-b fs-zv" id="fs-z0" data-fst="z0" title="Back to 100%">${Math.round(z*100)}%</button><button type="button" class="cst-b" id="fs-zin" data-fst="zin" aria-label="Zoom in"${z>=4?' disabled':''}>+</button><span class="fs-tsep"></span><button type="button" class="cst-b${FS.drop?' on':''}" id="fs-drop" data-fst="drop" aria-pressed="${FS.drop}" title="Click a part of the flag to pick its colour (I)">⌖ Pick a colour</button>${FS.drop?'<span class="hint">Click the flag where the colour is.</span>':''}</div>`:''}
  <div class="cst-hist" aria-label="History"><span class="hint">History</span>${FS.hist.length?FS.hist.map((h,i)=>`<button type="button" class="cst-b" data-fst="jump" data-i="${i}">${esc(h.l)}</button>`).join(''):'<span class="hint">Your changes will be listed here; click one to go back to before it.</span>'}</div>${FS.keys?fsKeysHTML():''}`;
}
function fsFilm(n,f){const U=fsUses(f);return `<span class="cst-film-l">In use</span>${Object.entries(FS_SEE).map(([k,l])=>`<button type="button" class="cst-card fs-use${FS.see===k?' on':''}" data-fst="see" data-v="${k}" aria-pressed="${FS.see===k}">${U[k]}<span>${esc(l)}</span></button>`).join('')}${fsAl||fsPv?'':`<span class="cst-film-l">Variants</span>${fsVariants(f,n).map(([k,l,,s])=>`<button type="button" class="cst-card fs-var" data-fst="tab" data-v="var">${s.replace('<svg','<svg class="fs-vsvg"')}<span>${esc(l)}</span></button>`).join('')}`}`;}
const FS_TABS={style:'Style',stripes:'Stripes',colour:'Colour',charges:'Charges',words:'Words',up:'Upload',mean:'Meaning',var:'Variants',hist:'Versions',share:'Share'};
/* the tabs an alliance's banner takes (meaning, variants, versions and sharing are a nation's flag's) */
const FS_AL_TABS=['style','stripes','colour','charges','words'];
function fsSeg(lab,f,opts,cur){return `<div class="cst-row"><span class="cst-lab">${lab}</span><div class="cst-seg">${opts.map(([v,l,locked,how])=>`<button type="button" class="cst-b${String(cur)===String(v)?' on':''}${locked?' lk':''}" data-fst="${locked?'locked':'set'}" data-f="${f}" data-v="${esc(String(v))}" aria-pressed="${String(cur)===String(v)}"${locked?` title="${esc(how||'')}"`:''}>${locked?CZ_LOCK:''}${esc(l)}</button>`).join('')}</div></div>`;}
function fsLk(id,inner,nm){return `<span data-ux-unlock="${esc(id)}" class="tile cz-tl" role="img" aria-label="${esc(nm)}, locked. ${esc(unlockHow(id))}" title="${esc(nm)}: ${esc(unlockHow(id))}">${inner}${CZ_LOCK}</span>`;}
/* the patterns, grouped and named (round four: 44 of them in one unlabelled grid were hard to find) */
const FS_PGRP=[['Stripes and bands',['tri-h','tri-v','tri-w','bi-h','bi-v','stripes','str7','str5t','pale','chief','wavy','wave2','dancetty','band','diag','diag3','bendy','disc-band','meander','hoistbar']],
  ['Crosses',['cross','centre','saltire','saltire-b','quart-cross','per-saltire','pall']],['Triangles and chevrons',['chevron','hoist','hoist-s','serrated','pile','chev3','lozenge']],
  ['Quarters and cantons',['quarters','canton','str-canton','bord-canton','checky','gyronny']],['Borders and more',['border','orle','compony','plain','sunburst','hsun','embattled','peaks','serpent','fdawn','fcharter','camo','ermine','portico','constellation']]];
function fsPatTiles(f){
  const held=new Set(fsAl?Object.keys(PATTERNS).filter(p=>alPatOk(p,fsAl.lv)||f.p===p):fgPatKeys(f)),grp=FS_PGRP.map(([h,ks])=>[h,ks.filter(k=>PATTERNS[k])]),rest=Object.keys(PATTERNS).filter(k=>!grp.some(g=>g[1].includes(k)));if(rest.length)grp[grp.length-1][1].push(...rest);
  const tile=p=>{const nm=PATTERNS[p][0],art=flagSVG({p,c:f.c,e:'none',c4:f.c4},'')+`<span class="fs-tn">${esc(nm)}</span>`;
    return held.has(p)?`<button type="button" id="c-p-${p}" class="tile${f.p===p?' on':''}" data-fst="set" data-f="p" data-v="${p}" aria-pressed="${f.p===p}" aria-label="${esc(nm)}" title="${esc(nm)}">${art}</button>`:fsAl?fsAlLk(art,nm,AL_PAT_LV[p]||9):FG_PU[p]?fsLk(FG_PU[p],art,nm):'';};
  return `<div class="cst-row"><span class="cst-lab">Pattern</span>${grp.map(([h,ks])=>{const t=ks.map(tile).join('');return t?`<span class="fs-pg">${esc(h)}</span><div class="tiles fs-tiles fs-ptiles" role="group" aria-label="${esc(h)}">${t}</div>`:'';}).join('')}</div>`;
}
function fsEmbTiles(f){const embs=fsAl?Object.keys(EMBLEMS).filter(e=>alEmbOk(e,fsAl.lv)||f.e===e):fgEmbKeys(f),lockE=(fsAl?Object.keys(EMBLEMS):CZ_EMBS).filter(e=>!embs.includes(e));
  return `<div class="cst-row"><span class="cst-lab">Emblem</span><div class="tiles fs-tiles">${embs.map(e=>`<button type="button" id="c-e-${e}" class="tile${f.e===e?' on':''}" data-fst="set" data-f="e" data-v="${e}" aria-pressed="${f.e===e}" aria-label="${EMBLEMS[e]}" title="${EMBLEMS[e]}">${flagSVG({p:'plain',c:[f.c[0]],e,ec:f.ec},'',{emb:1.75})}</button>`).join('')}${lockE.map(e=>fsAl?fsAlLk(flagSVG({p:'plain',c:[f.c[0]],e,ec:f.ec},'',{emb:1.75}),EMBLEMS[e],AL_EMB_LV[e]||9):fsLk(e,flagSVG({p:'plain',c:[f.c[0]],e,ec:f.ec},'',{emb:1.75}),EMBLEMS[e])).join('')}</div></div>`;}
function fsRight(n,f){
  const tab=FS.tab;let b='';
  const pats=Object.keys(PATTERNS).map(k=>{const u=FG_PU[k];return [k,PATTERNS[k][0],!!u&&!czHolds(n,u,n.cz),u?unlockHow(u):''];});
  const embs=Object.keys(EMBLEMS).map(k=>{if(fsAl)return [k,EMBLEMS[k],!alEmbOk(k,fsAl.lv),'Opens at alliance level '+(AL_EMB_LV[k]||9)];const u=czU(k)?k:null;return [k,EMBLEMS[k],!!u&&!fgHeld(k),u?unlockHow(u):''];});
  if(tab==='style')b=`<div class="cst-row"><span class="cst-lab">Traditions</span><div class="cst-seg">${Object.entries(FS_TRAD).map(([k,t])=>`<button type="button" class="cst-b cst-out" data-fst="trad" data-v="${k}">${esc(t.nm)}</button>`).join('')}</div></div>
    ${fsPatTiles(f)}${fsSeg('Proportion','pr',Object.entries(FS_PR),f.pr||'')}
    ${fsSeg('Canton','cnon',[['0','None'],['1','A canton']],f.cn?'1':'0')}
    ${f.cn?fsSeg('Canton shape','cs',FS_CS,f.cs||'')+fsSeg('Canton stands','cp',[['','At the hoist'],['fly','At the fly'],['both','At both corners']],f.cp||''):''}
    ${f.cn?`<div class="cst-row"><label class="cst-lab" for="fs-c-cn">Canton colour</label><input type="color" id="fs-c-cn" data-fst-col="cn" value="${f.cn.toLowerCase()}"></div>${fsSeg('Canton charges','ca',[['ring','A ring'],['rows','Rows'],['one','One']],f.ca||'ring')}${cstRange('How many','ck',f.ck||(f.ca==='one'?1:12),1,24,1).replace(/data-cst-in/g,'data-fst-in').replace(/cst-r-/g,'fs-r-').replace(/cst-v-/g,'fs-v-')}${fsSeg('Canton charge','ce',embs.filter(x=>x[0]!=='none'),f.ce||'star')}<div class="cst-row"><label class="cst-lab" for="fs-c-cec">Charge colour</label><input type="color" id="fs-c-cec" data-fst-col="cec" value="${safeColor(f.cec,'#FFFFFF').toLowerCase()}"></div>`:''}
    ${fsSeg('Border','bd',[['','None'],['edge','Edging'],['frame','Frame'],['saw','Sawtooth hoist'],['fringe','Fringe']],f.bd||'')}
    ${f.bd?`<div class="cst-row"><label class="cst-lab" for="fs-c-bdc">Border colour</label><input type="color" id="fs-c-bdc" data-fst-col="bdc" value="${safeColor(f.bdc,safeColor(f.c4,'#C9961A')).toLowerCase()}"></div>`:''}
    ${fsSeg('Cloth','fb',[['','Flat'],['woven','Woven'],['seams','Sewn seams'],['silk','Silk']],f.fb||'')}
    ${f.rx?`<p class="hint">Remixed from the flag of ${esc(f.rx)}. <button type="button" class="linkish small" data-fst="unrx">Drop the credit</button></p>`:''}`;
  else if(tab==='colour'){const A=cz(n).a,arms=A&&Array.isArray(A.t)?A.t.map(t=>CZ_TINCT[t]&&CZ_TINCT[t][1]).filter(Boolean):[],note=(()=>{try{const N=cuOf(n).note;return [N.c1,N.c2];}catch(e){return [];}})(),alD=fsAl&&alById(fsAl.aid),sw=fsAl?[...new Set((alD?[alD.doc.col,alAccOf(alD.doc)]:[]).map(h=>safeColor(h,'')).filter(Boolean))]:[...new Set(arms.concat(note).map(h=>safeColor(h,'')).filter(Boolean))];
    const col=(k,l,v)=>`<div class="cst-row"><label class="cst-lab" for="fs-c-${k}">${l} <b class="cst-mono">${esc(v)}</b></label><div class="cst-sws"><input type="color" id="fs-c-${k}" data-fst-col="${k}" value="${v.toLowerCase()}">${sw.map(h=>`<button type="button" class="cst-sw" style="background:${h}" data-fst="sw" data-k="${k}" data-v="${h}" aria-label="${h}"></button>`).join('')}</div></div>`;
    const C=fsColours(f);
    b=`<div class="cst-row"><span class="cst-lab">Every colour in this flag <span class="hint">change one to change it everywhere it is used</span></span><div class="fs-every">${C.map(x=>`<label class="fs-ev${FS.pickC===x.c?' on':''}" title="${esc(x.c)}"><input type="color" id="fs-ev-${x.c.slice(1)}" data-fst-every="${x.c}" value="${x.c.toLowerCase()}" aria-label="${esc(x.c)}, in the ${esc(list(x.w))}"><span class="cst-mono">${x.c}</span><span class="hint">${esc(x.w.join(', '))}</span></label>`).join('')}</div><button type="button" class="cst-b cst-out" data-fst="drop" aria-pressed="${FS.drop}">⌖ Pick a colour from the flag</button></div>
    ${col('c0','First colour',f.c[0])}${col('c1','Second colour',f.c[1])}${col('c2','Third colour',f.c[2])}${col('ec','Emblem colour',safeColor(f.ec,'#F2C230'))}
    <div class="cst-row"><span class="cst-lab">Second colour from the first</span><div class="cst-seg">${[['comp','Complement'],['triad','Triad'],['split','Split'],['analog','Neighbour']].map(([k,l])=>`<button type="button" class="cst-b cst-out" data-fst="harm" data-v="${k}"><i class="cst-dot" style="background:${cstHarm(f.c[0],k)}"></i>${l}</button>`).join('')}</div></div>
    <p class="hint">${fsAl?'The swatches are the alliance’s colours on the map.':'The swatches come from your coat of arms and your banknotes.'}</p>
    ${fsAl?'':`<div class="cst-row"><span class="cst-lab">Palettes</span><div class="cst-seg">${(n.cuP||[]).map((P,i)=>`<button type="button" class="cst-b cst-out" data-fst="pal" data-v="${i}"><i class="cst-dot" style="background:${P.c1}"></i><i class="cst-dot" style="background:${P.c2}"></i>${esc(P.nm)}</button>`).join('')}<button type="button" class="cst-b cst-out" data-fst="palsave">Save the first two</button></div><span class="hint">Shared with the Note Studio.</span></div>`}
    <div class="cst-row"><span class="cst-lab">Surprise me keeps</span><div class="cst-seg">${[['p','The pattern'],['c','The colours'],['e','The emblem']].map(([k,l])=>`<button type="button" class="cst-b cst-out${FS.locks[k]?' on':''}" data-fst="slock" data-v="${k}" aria-pressed="${FS.locks[k]}">${FS.locks[k]?'🔒':'🔓'} ${l}</button>`).join('')}</div></div>`;}
  else if(tab==='charges')b=`${fsAl||fsPv?'':fsSeg('Your coat of arms on the flag','ar',[['','No'],['shield','The shield'],['full','The full arms']],f.ar||'')}${f.ar&&!fsAl&&!fsPv?'<p class="hint">The arms take the emblem’s place and follow when you change them in the Arms Studio or on Customise.</p>':''}
    ${cstRange('Turn the emblem','er',f.er||0,-180,180,5,(f.er||0)+'°').replace(/data-cst-in/g,'data-fst-in').replace(/cst-r-/g,'fs-r-').replace(/cst-v-/g,'fs-v-')}${fsSeg('Shadow','esh',[['','None'],['1','A soft shadow']],f.esh?'1':'')}
    ${fsEmbTiles(f)}
    ${f.e!=='none'?fsSeg('Arrangement','arr',[['one','One'],['ring','A ring'],['row','A row'],['cons','Constellation'],['scat','Scattered']],f.ea||(f.en>1?'ring':'one'))
      +(f.ea||f.en>1?cstRange('How many','ek',f.ea?(f.ek||6):(f.en||7),f.ea?2:3,f.ea?24:12,1).replace(/data-cst-in/g,'data-fst-in').replace(/cst-r-/g,'fs-r-').replace(/cst-v-/g,'fs-v-'):'')
      +fsSeg('Size','es',[['s','Small'],['','Usual'],['l','Large']],f.es||'')+fsSeg('Frame','eo',[['','None'],['1','Outline'],['2','Ring'],['3','Disc']],f.eo||''):''}
    <p class="hint">Symmetry tools (mirror, rotate, repeat) work on the layer you pick in Layers.</p>`;
  else if(tab==='stripes'){const n=f.sn||0,cs=Array.isArray(f.scs)&&f.scs.length===n?f.scs:Array.from({length:n},(_,i)=>i%2?f.c[1]:f.c[0]),ws=Array.isArray(f.sw)&&f.sw.length===n?f.sw:Array(n).fill(1);
    b=`${fsSeg('Your own stripes','snon',[['0','No, the pattern'],['1','Yes']],n?'1':'0')}
    ${n?`${fsSeg('They run','so',[['','Across'],['v','Upright']],f.so||'')}${cstRange('How many','sn',n,2,13,1).replace(/data-cst-in/g,'data-fst-in').replace(/cst-r-/g,'fs-r-').replace(/cst-v-/g,'fs-v-')}
      ${fsSeg('Their edges','sv',[['','Straight'],['wave','Wavy'],['zig','Zigzag'],['curve','Curved']],f.sv||'')}
      <div class="cst-row"><span class="cst-lab">Each stripe: its colour and width</span><div class="fs-stripes">${cs.map((c,i)=>`<div class="fs-sr"><span class="cst-mono">${i+1}</span><input type="color" id="fs-sc-${i}" data-fst-scol="${i}" value="${c.toLowerCase()}" aria-label="Colour of stripe ${i+1}"><input type="range" id="fs-sw-${i}" data-fst-sw="${i}" min="1" max="6" step="1" value="${ws[i]}" aria-label="Width of stripe ${i+1}"></div>`).join('')}</div></div>`:''}
    ${fsSeg('Four quarters','q4on',[['0','No'],['1','Four fields of their own']],Array.isArray(f.q4)?'1':'0')}
    ${Array.isArray(f.q4)?`<div class="cst-row"><span class="cst-lab">The quarters</span><div class="cst-sws">${f.q4.map((c,i)=>`<input type="color" id="fs-q-${i}" data-fst-q="${i}" value="${c.toLowerCase()}" aria-label="Quarter ${i+1}">`).join('')}</div></div>`:''}
    <p class="hint">Your own stripes or quarters take the place of the pattern; the canton, emblem, border and layers stay on top.</p>`;}
  else if(tab==='words')b=`<div class="cst-row"><label class="cst-lab" for="fs-t-tx">Words on the flag</label><input class="input" id="fs-t-tx" data-fst-txt="tx" maxlength="30" value="${esc(f.tx||'')}" placeholder="${esc(n.motto||'A motto, or your nation’s name')}"></div>
    ${f.tx?`${fsSeg('Where','tp',[['','Along the foot'],['top','Along the top'],['centre','In the middle'],['band','On a band']],f.tp||'')}${fsSeg('Typeface','tf',[['','Roman capitals'],['sans','Plain'],['script','Handwriting'],['mono','Typewriter'],['scr','Your script']],f.tf||'')}
      <div class="cst-row"><label class="cst-lab" for="fs-c-tc">Colour</label><input type="color" id="fs-c-tc" data-fst-col="tc" value="${safeColor(f.tc,'#FFFFFF').toLowerCase()}"></div>`:'<p class="hint">Up to thirty letters. Vexillologists warn that words are hard to read from afar; the check says so too.</p>'}`;
  else if(tab==='hist'){const H=Array.isArray(n.fgH)?n.fgH:[],V=Array.isArray(n.fgV)?n.fgV:[];b=`<div class="cst-row"><span class="cst-lab">Saved versions <span class="fs-opt">${V.length} / ${FSV_MAX}</span></span><button type="button" class="cst-b cst-pri" id="fs-vsave" data-fst="vsave">Save this as a version</button>${V.length>=FSV_MAX?'<span class="hint">The oldest makes room for it.</span>':''}</div>
    ${V.length?`<div class="fs-hist fs-vers">${V.map((v,i)=>`<figure class="fs-hfig fs-vf${FS.cmp===i?' on':''}">${flagSVG(flagNorm(v.f,n),v.nm)}<figcaption><b>${esc(v.nm)}</b>${v.t?' · '+esc(fmtDate(v.t)):''}<br><button type="button" class="linkish small" data-fst="vload" data-v="${i}">Open</button> · <button type="button" class="linkish small" data-fst="vcmp" data-v="${i}" aria-pressed="${FS.cmp===i}">${FS.cmp===i?'Stop comparing':'Compare'}</button> · <button type="button" class="linkish small" data-fst="vdel" data-v="${i}" aria-label="Delete ${esc(v.nm)}">Delete</button></figcaption></figure>`).join('')}</div>`:'<p class="hint">Keep up to six designs to come back to, or to compare beside the flag.</p>'}
    <div class="cst-ph">Flown before</div><p class="hint">Every flag your nation has flown before this one. Open one to fly it again (Save flag keeps it).</p>${H.length?`<div class="fs-hist">${H.slice().reverse().map((h,i)=>{const j=H.length-1-i;return `<figure class="fs-hfig">${flagSVG(flagNorm(h.f,n),'')}<figcaption>${esc(h.a?fmtDate(h.a):'From the founding')} – ${esc(fmtDate(h.b))}<br><button type="button" class="cst-b cst-out" data-fst="hload" data-v="${j}">Open this flag</button></figcaption></figure>`;}).join('')}</div>`:'<p class="hint">Your nation has flown only this flag so far.</p>'}`;}
  else if(tab==='mean')b=fsMeanHTML(f,n);
  else if(tab==='up')b=fuTabHTML(f,n);
  else if(tab==='var')b=`<p class="hint">Each variant comes from your flag and follows it when you change it.</p>${fsVariants(f,n).map(([k,l,d,s])=>`<figure class="fs-vfig">${s.replace('<svg','<svg class="fs-vbig"')}<figcaption><b>${esc(l)}</b><br><span class="hint">${esc(d)}</span></figcaption></figure>`).join('')}`;
  else b=`<div class="cst-row"><span class="cst-lab">Certamen</span><button type="button" class="cst-b cst-out" data-fst="ct">Open Certamen</button><span class="hint">Flags compete in Vexillum, one week of every Certamen season, which enters the flag your nation flies. Save this design to fly it.</span></div>
    <div class="cst-row"><span class="cst-lab">One look</span><button type="button" class="cst-b cst-out" data-fst="look">Give the banknotes and coins this flag’s colours</button><span class="hint">The notes take the first two colours, and the coins carry the flag.</span></div>
    <div class="cst-row"><span class="cst-lab">Export</span><div class="cst-seg"><button type="button" class="cst-b cst-out" data-fst="svg">SVG</button><button type="button" class="cst-b cst-out" data-fst="png">PNG</button></div></div>
    ${fsShareRow()}`;
  if(FS.guide>=0&&!fsAl&&!fsPv)return fsGuideHTML(n,f);
  return `<div class="cst-tabs" role="tablist">${Object.entries(FS_TABS).filter(([k])=>!(fsAl||fsPv)||FS_AL_TABS.includes(k)).map(([k,l])=>`<button type="button" role="tab" class="cst-tab${k===tab?' on':''}" data-fst="tab" data-v="${k}" aria-selected="${k===tab}">${l}</button>`).join('')}</div><div class="cst-tp">${fsAl?`<p class="hint fs-alnote">Level ${fsAl.lv} of the alliance: patterns and emblems open as it grows. Any colour, stripes of your own, a canton, a border, layers and words are open now.</p>`:fsPv?prvFsNote():fsGuideOffer(n)}${b}</div>`;
}
function fsPaint(only){
  const el=document.getElementById('fg-st');if(!el||!FS.on)return;const n=fsN();if(!n){fsClose();return;}const f=fsDraft();fgCanon(f);
  const live=()=>{if(fsAl||fsPv)return;try{FLAG_SCOPES.c.live(f);}catch(e){}};
  if(only==='stage'){const s=document.getElementById('fs-stage'),fm=document.getElementById('fs-film'),l=document.getElementById('fs-left'),bar=document.getElementById('fs-bar');const cv0=document.getElementById('fs-cv'),sl=cv0?[cv0.scrollLeft,cv0.scrollTop]:null;if(s)s.innerHTML=fsStage(n,f);const cv1=document.getElementById('fs-cv');if(cv1&&sl){cv1.scrollLeft=sl[0];cv1.scrollTop=sl[1];}if(fm)fm.innerHTML=fsFilm(n,f);if(l&&!l.contains(document.activeElement))l.innerHTML=fsLeft(n,f);if(bar&&!bar.contains(document.activeElement))bar.innerHTML=fsBar(n,f);live();fsAlikeSoon();fsAroundSoon();return;}
  const foc=document.activeElement&&el.contains(document.activeElement)?document.activeElement.id:'';
  const cv0=document.getElementById('fs-cv'),sl=cv0?[cv0.scrollLeft,cv0.scrollTop]:null;
  el.innerHTML=`<div id="fs-bar">${fsBar(n,f)}</div><div class="cst-main"><aside class="cst-pane" id="fs-left">${fsLeft(n,f)}</aside><section class="cst-pane cst-stage" id="fs-stage">${fsStage(n,f)}</section><aside class="cst-pane" id="fs-right">${fsRight(n,f)}</aside></div><div class="cst-film" id="fs-film">${fsFilm(n,f)}</div>`;
  const cv1=document.getElementById('fs-cv');if(cv1&&sl){cv1.scrollLeft=sl[0];cv1.scrollTop=sl[1];}
  if(foc){const x=document.getElementById(foc);if(x)x.focus({preventScroll:true});}live();fsAlikeSoon();fsAroundSoon();
}
/* ── the actions ── */
function fsSet(k,v,label){
  const n=fsN();
  fsDo(label,f=>{
    if(k==='p'){f.p=v;}
    else if(k==='pr'){if(v)f.pr=v;else delete f.pr;}
    else if(k==='cnon'){if(v==='1'){f.cn=f.cn||f.c[2]||'#152450';f.ca=f.ca||'ring';}else{for(const q of ['cn','ce','ck','ca','cec','cp','cs'])delete f[q];}}
    else if(k==='ca'){f.ca=v;if(v==='one')f.ck=1;else if(!f.ck||f.ck===1)f.ck=v==='ring'?12:9;}
    else if(k==='ce')f.ce=v;
    else if(k==='bd'){if(v)f.bd=v;else{delete f.bd;delete f.bdc;}}
    else if(k==='e'){f.e=v;if(v==='none'){delete f.ea;delete f.ek;}}
    else if(k==='arr'){delete f.ea;delete f.ek;delete f.en;if(v==='ring')f.en=7;else if(v!=='one'){f.ea=v;f.ek=v==='row'?3:6;}}
    else if(k==='es'){if(v)f.es=v;else delete f.es;}
    else if(k==='eo'){if(v)f.eo=+v;else delete f.eo;}
    else if(k==='ar'){if(v){f.ar=v;f.arm=czCleanArms((n.cz&&n.cz.a)||czDefaultArms(n,1));}else{delete f.ar;delete f.arm;}}
    else if(k==='snon'){if(v==='1'){f.sn=f.sn||3;}else for(const q of ['sn','so','sw','scs','sv'])delete f[q];}
    else if(k==='q4on'){if(v==='1')f.q4=[f.c[0],f.c[1],f.c[1],f.c[0]];else delete f.q4;}
    else if(k==='esh'){if(v)f.esh=1;else delete f.esh;}
    else if(['cp','cs','so','sv','tp','tf','fb'].includes(k)){if(v)f[k]=v;else delete f[k];if(k==='tf'){if(v==='scr'){const q=scrForFlag(scrOf(S.nation),f.tx||'');if(q)f.ts=q;else delete f.tf;}else delete f.ts;}}
  });
  fsPaint();
}
function fsSurprise(){
  const n=fsN(),r=rng(hash(String(n.seed||n.name)+':fs:'+Date.now())),pick=a=>a[Math.floor(r()*a.length)];
  const pats=Object.keys(PATTERNS).filter(k=>fsAl?alPatOk(k,fsAl.lv):!FG_PU[k]||czHolds(n,FG_PU[k],n.cz)),embs=Object.keys(EMBLEMS).filter(k=>k!=='none'&&fsEmbOk(k));
  const pal=FS_PALS.map(x=>x[1]);
  fsDo('Surprise me',f=>{if(!FS.locks.p)f.p=pick(pats);if(!FS.locks.c){f.c=pick(pal).slice();if(r()<.5)f.c.reverse();f.ec=r()<.5?'#FFFFFF':'#F2C230';}
    if(!FS.locks.e){f.e=r()<.25?'none':pick(embs);delete f.ea;delete f.en;delete f.ex;delete f.ey;delete f.esc;if(r()<.25&&f.e!=='none'){f.ea=pick(FG_EA);f.ek=3+Math.floor(r()*6);}}
    if(r()<.2){f.cn=f.c[2];f.ca='ring';f.ck=7+Math.floor(r()*8);delete f.cs;}else{for(const q of ['cn','ce','ck','ca','cec','cs'])delete f[q];}
    if(r()<.2)f.bd=pick(FG_BD);else delete f.bd;});
  fsPaint();
}
function fsRemixList(){let T;try{T=territory();}catch(e){return [];}const me=S.nation;return T&&T.list?T.list.filter(x=>x&&x.n&&!x.npc&&!x.me&&!x.hid&&x.n!==me&&x.n.flag&&x.id).slice(0,40):[];}
function fsRemix(id){const x=fsRemixList().find(r=>r.id===id);if(!x)return;const g=flagNorm(clone(x.n.flag),S.nation);fsDo('Remixed the flag of '+x.n.name,f=>{for(const k of Object.keys(f))delete f[k];Object.assign(f,g,{rx:x.n.name});});toast(`The flag of ${x.n.name} is your starting point, without the parts your nation has not unlocked. Its name stays as credit until you drop it.`);fsPaint();}
function fsVersions(fn){const n=fsN(),m=clone(n);m.fgV=fn(Array.isArray(n.fgV)?n.fgV.slice():[]).slice(-FSV_MAX);if(!m.fgV.length)delete m.fgV;commit(m);}
async function fsExport(kind){
  const f=S.czFlag,n=fsN(),nm=fsAl?fsAl.name:fsPv?fsPv.name:n.name,svg=await fuReady(flagSVG(f,(fsAl?'Banner of ':'Flag of ')+nm).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')),base=String(nm||'flag').toLowerCase().replace(/[^a-z0-9]+/g,'-');
  if(kind==='svg'){cstDown(new Blob([svg],{type:'image/svg+xml'}),base+'-flag.svg');toast('The flag is saved as an SVG.');return;}
  const vb=(svg.match(/viewBox="[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)"/)||[0,300,200]).slice(1).map(Number),k=1200/Math.max(vb[0],vb[1]),img=new Image(),u=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  img.onload=()=>{const cv=document.createElement('canvas');cv.width=Math.round(vb[0]*k);cv.height=Math.round(vb[1]*k);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);URL.revokeObjectURL(u);cv.toBlob(b=>{if(b){cstDown(b,base+'-flag.png');toast('The flag is saved as a picture.');}},'image/png');};
  img.onerror=()=>{URL.revokeObjectURL(u);toast('The picture could not be made in this browser. Export SVG instead.');};img.src=u;
}
function fsLook(){
  const n=fsN(),f=S.czFlag,m=clone(n),cur=Object.assign({},m.cur||{});cur.note=Object.assign({},cur.note,{c1:safeColor(f.c[0],'#1D6A5C'),c2:safeColor(f.c[1],'#6A3DB3')});cur.coin=Object.assign({},cur.coin,{emb:'flag'});
  const cl=cuClean(cur);if(cl)m.cur=cl;commit(m);toast('Your banknotes now print in the flag’s first two colours, and the coins carry the flag.');
}
/* where a dragged part snaps: its centre, or a layer's edges, to the flag's centre, thirds, quarters, canton and
   edges, and to the other layers' centres and edges (flag units) */
function fsSnapTo(f,k,x,y){
  const L=f.layers||[],me=k==='emb'?null:L[+k.slice(1)],hw=me&&!me.r?me.w*1.5:0,hh=me&&!me.r?me.h:0,X=[150,100,200,75,225,65,130,0,300],Y=[100,50,150,200/3,400/3,0,200];
  L.forEach((l,i)=>{if(l===me||l.hd)return;const B=fsLayBox(l);X.push(B.x);Y.push(B.y);if(!l.r){X.push(B.x-B.w/2,B.x+B.w/2);Y.push(B.y-B.h/2,B.y+B.h/2);}});
  const best=(v,half,T)=>{let r=null,d=4;for(const t of T)for(const o of half?[0,-half,half]:[0]){const dd=Math.abs(v+o-t);if(dd<d){d=dd;r=[t-o,t];}}return r;};
  const bx=best(x,hw,X),by=best(y,hh,Y);if(bx){x=bx[0];FS.snap.x=bx[1];}if(by){y=by[0];FS.snap.y=by[1];}return {x,y};
}
/* ── dragging the emblem or a layer ── */
document.addEventListener('pointerdown',e=>{
  if(!FS.on)return;const cvx=e.target.closest&&e.target.closest('#fg-st #fs-cv');
  /* two fingers on the flag zoom it */
  if(cvx&&e.pointerType==='touch'){FSP.set(e.pointerId,[e.clientX,e.clientY]);if(FSP.size===2){const [a,b]=[...FSP.values()];FSPZ={d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,z:FS.zoom||1};FS.drag=null;FS.pan=null;return;}}
  if(e.button>0)return;
  if(FS.drop&&cvx){e.preventDefault();fsDropAt(e);return;}
  const ov=e.target.closest&&e.target.closest('#fg-st .cst-ov');if(!ov)return;
  const ro=e.target.closest('[data-frot]'),hd=ro||e.target.closest('[data-fh]'),pt=e.target.closest('[data-fpart]');let k=hd?FS.sel:pt?pt.dataset.fpart:null;
  if(!k){if((FS.zoom||1)>1&&cvx){e.preventDefault();FS.pan={x0:e.clientX,y0:e.clientY,sl:cvx.scrollLeft,st:cvx.scrollTop};}return;}
  /* Shift, Ctrl or Cmd: a layer joins the several picked (or leaves them), and nothing moves */
  if(!hd&&/^l\d+$/.test(k)&&(e.shiftKey||e.ctrlKey||e.metaKey)){e.preventDefault();fsPickLayer(fsLI(k),true);fsPaint('stage');const lp=document.getElementById('fs-left');if(lp&&lp.contains(document.activeElement))lp.innerHTML=fsLeft(fsN(),S.czFlag);return;}
  if(FS.lock[k]){toast('That part is locked. Unlock it in Layers to move it.');return;}
  if(k!=='emb'&&!fsLay()){toast('Moving layers opens with the Founding Charter.');return;}
  e.preventDefault();if(!hd){if(/^l\d+$/.test(k)){if(!FS.multi.has(k))fsPickLayer(fsLI(k),false);else FS.sel=k;}else{FS.sel=k;FS.multi.clear();}}
  const f=S.czFlag,r=ov.getBoundingClientRect(),vb=ov.viewBox.baseVal,u=Math.max(vb.width/r.width,vb.height/r.height);
  const l=k==='emb'?null:f.layers[+k.slice(1)],B=k==='emb'?fsEmbBox(f):null;
  if(ro&&k==='emb')return;const ovr=ov.getBoundingClientRect();
  const many=!hd&&l&&FS.multi.size>=2&&FS.multi.has(k)?[...FS.multi].map(fsLI).filter(i=>f.layers[i]&&!FS.lock['l'+i]).map(i=>({i,x:f.layers[i].x,y:f.layers[i].y})):null;
  FS.drag={k,many,size:!!hd&&!ro,rot:!!ro,cx:ovr.left+(l?l.x*3:0)/u-(vb.x||0)/u,cy:ovr.top+(l?l.y*2:0)/u-(vb.y||0)/u,or:l?l.r:0,x0:e.clientX,y0:e.clientY,u,ox:k==='emb'?B.x:l.x*3,oy:k==='emb'?B.y:l.y*2,os:k==='emb'?(f.esc||1):l.w,oh:l?l.h:0,started:false};
});
document.addEventListener('pointermove',e=>{
  if(FSPZ&&FSP.has(e.pointerId)){FSP.set(e.pointerId,[e.clientX,e.clientY]);if(FSP.size===2){const [a,b]=[...FSP.values()];fsZoomTo(FSPZ.z*Math.hypot(a[0]-b[0],a[1]-b[1])/FSPZ.d);}return;}
  if(FS.pan){const cv=document.getElementById('fs-cv');if(cv){cv.scrollLeft=FS.pan.sl-(e.clientX-FS.pan.x0);cv.scrollTop=FS.pan.st-(e.clientY-FS.pan.y0);}return;}
  const D=FS.drag;if(!D)return;const dx=(e.clientX-D.x0)*D.u,dy=(e.clientY-D.y0)*D.u;if(!D.started&&Math.abs(dx)+Math.abs(dy)<1)return;
  const f=S.czFlag;if(!D.started){D.started=true;const lab=(D.size?'Resized ':'Moved ')+(D.many?D.many.length+' layers':D.k==='emb'?'the emblem':'layer '+(+D.k.slice(1)+1));FS.hist.push({l:lab,d:JSON.stringify(f),t:Date.now()});FS.fut=[];}
  FS.snap={};
  if(D.rot){const l=f.layers[+D.k.slice(1)];let a=Math.atan2(e.clientY-D.cy,e.clientX-D.cx)*180/Math.PI+90;if(!e.altKey){const q=Math.round(a/15)*15;if(Math.abs(a-q)<5)a=q;}a=((Math.round(a)+540)%360)-180;l.r=a;}
  else if(D.size){if(D.k==='emb')f.esc=Math.round(clamp(D.os*(1+(dx+dy)/120),.4,2.5)*100)/100;else{const l=f.layers[+D.k.slice(1)];l.w=Math.round(clamp(D.os+dx/3,2,150)*10)/10;l.h=Math.round(clamp(D.oh+dy/2,2,150)*10)/10;}}
  else{let x=D.ox+dx,y=D.oy+dy;if(!e.altKey){const sn=fsSnapTo(f,D.k,x,y);x=sn.x;y=sn.y;}
    x=clamp(x,0,300);y=clamp(y,0,200);if(D.k==='emb'){f.ex=Math.round(x/3*10)/10;f.ey=Math.round(y/2*10)/10;delete f.ep;}else{const l=f.layers[+D.k.slice(1)];l.x=Math.round(x/3*10)/10;l.y=Math.round(y/2*10)/10;
      /* the rest of the picked layers move by as much */
      if(D.many){const ddx=l.x-D.ox/3,ddy=l.y-D.oy/2;for(const m of D.many){const o=f.layers[m.i];if(!o||o===l)continue;o.x=Math.round(clamp(m.x+ddx,0,100)*10)/10;o.y=Math.round(clamp(m.y+ddy,0,100)*10)/10;}}}}
  const pap=document.querySelector('#fg-st .fs-flag');if(pap)pap.innerHTML=flagSVG(f,'Your flag')+fsOverlay(f);
});
document.addEventListener('pointerup',e=>{FSP.delete(e.pointerId);if(FSP.size<2)FSPZ=null;if(FS.pan){FS.pan=null;return;}const D=FS.drag;if(!D)return;FS.drag=null;FS.snap=null;if(D.started){fgCanon(S.czFlag);fsPaint();}else if(FS.on)fsPaint('stage');});
document.addEventListener('pointercancel',e=>{FSP.delete(e.pointerId);if(FSP.size<2)FSPZ=null;FS.pan=null;});
document.addEventListener('keydown',e=>{
  if(!FS.on)return;const tg=e.target,typing=tg&&/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)&&tg.type!=='range'&&tg.type!=='color';
  if(e.key==='Escape'){e.preventDefault();if(FS.keys){FS.keys=false;fsPaint('stage');return;}if(FS.drop){FS.drop=false;fsPaint('stage');return;}fsClose();return;}
  if((e.ctrlKey||e.metaKey)&&!typing){const k=e.key.toLowerCase();if(k==='z'&&!e.shiftKey){e.preventDefault();fsUndo();return;}if(k==='y'||k==='z'&&e.shiftKey){e.preventDefault();fsRedo();return;}
    /* round four: copy, paste, duplicate, pick all, group */
    if(k==='c'&&fsSelIdx(S.czFlag).length&&!String(getSelection&&getSelection()||'')){e.preventDefault();fsCopy();return;}
    if(k==='v'&&FS.clip&&FS.clip.length){e.preventDefault();fsPaste();return;}
    if(k==='d'){e.preventDefault();const ix=fsSelIdx(S.czFlag);if(ix.length===1)document.getElementById('fs-dup')?.click();else if(ix.length){FS.clip=ix.map(i=>clone(S.czFlag.layers[i]));fsPaste();}return;}
    if(k==='a'&&(S.czFlag.layers||[]).length&&tg&&tg.closest&&tg.closest('#fg-st')){e.preventDefault();FS.multi.clear();S.czFlag.layers.forEach((l,i)=>FS.multi.add('l'+i));FS.sel='l'+(S.czFlag.layers.length-1);if(FS.multi.size<2)FS.multi.clear();fsPaint();return;}
    if(k==='g'){e.preventDefault();fsGroup(!e.shiftKey);return;}
    if(k==='='||k==='+'){e.preventDefault();fsZoomStep(1);return;}if(k==='-'){e.preventDefault();fsZoomStep(-1);return;}if(k==='0'){e.preventDefault();fsZoomTo(1);return;}}
  if(!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    if(e.key==='?'){e.preventDefault();FS.keys=!FS.keys;fsPaint('stage');return;}
    if(e.key==='+'||e.key==='='){e.preventDefault();fsZoomStep(1);return;}if(e.key==='-'){e.preventDefault();fsZoomStep(-1);return;}if(e.key==='0'){e.preventDefault();fsZoomTo(1);return;}
    if(e.key==='i'||e.key==='I'){if(FS.see!=='pole')FS.see='pole';FS.drop=!FS.drop;e.preventDefault();fsPaint('stage');return;}
    if((e.key==='Delete'||e.key==='Backspace')&&fsSelIdx(S.czFlag).length&&tg&&tg.closest&&tg.closest('#fs-stage,#fs-left')){e.preventDefault();fsDelSel();return;}}
  const ar={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!ar||typing||e.ctrlKey||e.metaKey||e.altKey||!tg||!tg.closest||!tg.closest('#fs-stage'))return;
  const f=S.czFlag,k=FS.sel,m=e.shiftKey?5:1;
  /* several picked: they move together */
  {const ix=fsSelIdx(f);if(ix.length>=2&&fsLay()){e.preventDefault();fsDo('Nudged '+ix.length+' layers',g=>{for(const i of ix){if(FS.lock['l'+i])continue;const l=g.layers[i];l.x=clamp(l.x+ar[0]*m,0,100);l.y=clamp(l.y+ar[1]*m,0,100);}});fsPaint('stage');document.getElementById('fs-cv')?.focus({preventScroll:true});return;}}
  if(FS.lock[k])return;
  if(k==='emb'&&fsEmbOn(f)){e.preventDefault();const B=fsEmbBox(f);fsDo('Nudged the emblem',g=>{g.ex=Math.round(clamp(B.x/3+ar[0]*m,0,100)*10)/10;g.ey=Math.round(clamp(B.y/2+ar[1]*m,0,100)*10)/10;delete g.ep;});fsPaint('stage');document.getElementById('fs-cv')?.focus({preventScroll:true});}
  else if(/^l\d+$/.test(k)&&f.layers&&f.layers[+k.slice(1)]&&fsLay()){e.preventDefault();fsDo('Nudged layer '+(+k.slice(1)+1),g=>{const l=g.layers[+k.slice(1)];l.x=clamp(l.x+ar[0]*m,0,100);l.y=clamp(l.y+ar[1]*m,0,100);});fsPaint('stage');document.getElementById('fs-cv')?.focus({preventScroll:true});}
});
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-fst]');if(!el||!S.nation)return;const a=el.dataset.fst,v=el.dataset.v,k=el.dataset.k;
  if(a==='open'){e.preventDefault();fsOpen();return;}if(!FS.on)return;
  const L=()=>S.czFlag.layers||(S.czFlag.layers=[]);
  /* a banner keeps none of a nation's flag's own things: versions, the competition, palettes, the guide */
  if(fsAl&&['look','vsave','vload','vcmp','vdel','hload','pal','palsave','guide','gpal'].includes(a))return;
  /* nor a division's: those are the national flag's (its palettes it may use) */
  if(fsPv&&['look','vsave','vload','vcmp','vdel','hload','guide','gpal'].includes(a))return;
  switch(a){
    case 'close':fsClose();break;case 'undo':fsUndo();break;case 'redo':fsRedo();break;case 'jump':while(FS.hist.length>+el.dataset.i)fsUndo();break;
    case 'guides':case 'check':FS[a]=!FS[a];fsPaint();break;
    case 'see':FS.see=v;fsPaint('stage');break;
    case 'tab':FS.tab=v;FS.guide=-1;fsPaint();break;
    case 'save':if(fsAl){alFsSave();break;}if(fsPv){prvFsSave();break;}if(czFlagSave()){S.czFlag=clone(S.nation.flag);S.czFlagBase=JSON.stringify(S.nation.flag);FS.hist=[];FS.fut=[];if(FS.guide>=0)fsGuideDone();fsPaint();}break;
    case 'svg':fsExport('svg');break;case 'png':fsExport('png');break;case 'xs':fsShareSize(v);break;
    case 'surprise':fsSurprise();break;case 'slock':FS.locks[v]=!FS.locks[v];fsPaint();break;
    case 'ct':fsClose();go('certamen');break;case 'look':fsLook();break;
    case 'pick':if(/^l\d+$/.test(k))fsPickLayer(fsLI(k),e.shiftKey||e.ctrlKey||e.metaKey);else{FS.sel=k;FS.multi.clear();}fsPaint();break;case 'lock':FS.lock[k]=!FS.lock[k];fsPaint();break;
    /* round four */
    case 'more':FS.more=!FS.more;fsPaint();document.querySelector('#fg-st [data-fst="more"]')?.focus({preventScroll:true});break;
    case 'keys':FS.keys=!FS.keys;fsPaint('stage');break;
    case 'fix':fsFix(v);break;
    case 'drop':if(FS.see!=='pole')FS.see='pole';FS.drop=!FS.drop;fsPaint();break;
    case 'zin':fsZoomStep(1);break;case 'zout':fsZoomStep(-1);break;case 'z0':fsZoomTo(1);break;
    case 'copy':fsCopy();break;case 'paste':fsPaste();break;case 'cstyle':fsCopyStyle();break;case 'pstyle':fsPasteStyle();break;
    case 'group':fsGroup(true);break;case 'ungroup':{const l=(S.czFlag.layers||[])[fsLI(FS.sel)];if(FS.multi.size<2&&l&&l.g){S.czFlag.layers.forEach((x,j)=>{if(x.g===l.g)FS.multi.add('l'+j);});}fsGroup(false);break;}
    case 'mal':fsLineUp(v);break;case 'dist':fsSpread(v);break;case 'mdel':fsDelSel();break;
    case 'guide':if(FS.guide>=0)fsGuideDone();else{FS.guide=0;FS.more=false;}fsPaint();break;
    case 'gno':fsGuideDone();fsPaint();break;case 'gquit':fsGuideDone();fsPaint();break;
    case 'gnext':FS.guide=Math.min(FS_GUIDE.length-1,FS.guide+1);fsPaint();document.getElementById('fs-gnext')?.focus({preventScroll:true});break;
    case 'gback':FS.guide=Math.max(0,FS.guide-1);fsPaint();break;
    case 'gpal':{const P=FS_PALS[+v];if(P)fsDo('Colours: '+P[0],f=>{f.c=P[1].slice();});fsPaint();break;}
    case 'vsave':{const V=fsN().fgV||[],nm='Version '+((V.length?Math.max(...V.map(x=>+(/^Version (\d+)$/.exec(x.nm)||[0,0])[1])):0)+1);fsVersions(Lv=>Lv.concat({nm,t:Date.now(),f:clone(S.czFlag)}));toast(`Saved as “${nm}”.`);if(FS.guide>=0)fsGuideDone();fsPaint();break;}
    case 'vload':{const V=fsN().fgV||[],x=V[+v];if(x)fsDo(`Opened “${x.nm}”`,f=>{const g=flagNorm(clone(x.f),S.nation);for(const q of Object.keys(f))delete f[q];Object.assign(f,g);});fsPaint();break;}
    case 'vcmp':{const V=fsN().fgV||[];if(V[+v]){FS.cmp=FS.cmp===+v?-1:+v;FS.cmpN=null;}fsPaint();break;}
    case 'vdel':{const V=fsN().fgV||[],x=V[+v];if(x){fsVersions(Lv=>Lv.filter((y,j)=>j!==+v));if(FS.cmp===+v)FS.cmp=-1;else if(FS.cmp>+v)FS.cmp--;toast(`“${x.nm}” is deleted.`);}fsPaint();break;}
    case 'tog':if(k==='emb')fsSet('e',S.czFlag.e==='none'?'star':'none',S.czFlag.e==='none'?'Emblem: Star':'Emblem: none');else if(k==='cn')fsSet('cnon',S.czFlag.cn?'0':'1',S.czFlag.cn?'Canton off':'Canton on');else if(k==='bd')fsSet('bd',S.czFlag.bd?'':'edge',S.czFlag.bd?'Border off':'Border: Edging');else if(/^l\d+$/.test(k)){fsDo('Deleted layer '+(+k.slice(1)+1),f=>{f.layers.splice(+k.slice(1),1);if(!f.layers.length)delete f.layers;});FS.sel='emb';FS.multi.clear();fsPaint();}break;
    case 'set':{const lab={cs:'Canton shape',ar:'Arms on the flag',snon:'Own stripes',q4on:'Quarters',so:'Stripes run',sv:'Stripe edges',cp:'Canton stands',tp:'Words where',tf:'Typeface',fb:'Cloth',esh:'Shadow',p:'Pattern',pr:'Proportion',cnon:'Canton',ca:'Canton charges',ce:'Canton charge',bd:'Border',e:'Emblem',arr:'Arrangement',es:'Size',eo:'Frame'}[el.dataset.f]||el.dataset.f;fsSet(el.dataset.f,v,`${lab}: ${el.textContent.trim()||el.getAttribute('aria-label')||v}`);break;}
    case 'locked':toast('Locked. '+(el.title||''));break;
    case 'trad':{const T=FS_TRAD[v];if(T)fsDo('Tradition: '+T.nm,f=>{const keep=f.layers;for(const q of Object.keys(f))delete f[q];Object.assign(f,clone(T.f));if(keep)f.layers=keep;if(fsAl)alFlagGate(f,fsAl.lv);});fsPaint();if(FS.guide===0)document.querySelector(`#fg-st [data-fst="trad"][data-v="${v}"]`)?.focus({preventScroll:true});break;}
    case 'sw':fsColour(k,v);break;
    case 'harm':fsColour('c1',cstHarm(S.czFlag.c[0],v));break;
    case 'pal':{const P=(S.nation.cuP||[])[+v];if(P)fsDo('Palette: '+P.nm,f=>{f.c[0]=P.c1;f.c[1]=P.c2;});fsPaint();break;}
    case 'palsave':{const f=S.czFlag,Lp=S.nation.cuP||[],m=clone(S.nation);m.cuP=Lp.concat({nm:'Palette '+(Lp.length+1),c1:f.c[0],c2:f.c[1]}).slice(-8);commit(m);toast('Saved as Palette '+(Lp.length+1)+'.');fsPaint();break;}
    case 'emb0':fsDo('Emblem back in place',f=>{delete f.ex;delete f.ey;delete f.esc;});fsPaint();break;
    case 'hload':{const h=(S.nation.fgH||[])[+v];if(h)fsDo('Opened an old flag',f=>{const g=flagNorm(clone(h.f),S.nation);for(const q of Object.keys(f))delete f[q];Object.assign(f,g);});fsPaint();break;}
    case 'unrx':fsDo('Dropped the remix credit',f=>{delete f.rx;});fsPaint();break;
    /* Flag Studio uploads: where a new picture goes, a picture's fill or fit, picking or deleting one from the Upload tab */
    case 'upfit':FUP.fit=v==='emb'?'emb':'cover';fsPaint();break;
    case 'upfile':document.getElementById('fs-up-file')?.click();break;
    case 'upsl':{const i=fsLI(FS.sel);fsDo(v==='1'?'Picture fills its box':'Picture fits its box',f=>{const l=(f.layers||[])[i];if(!l||l.k!=='img')return;if(v==='1')l.sl=1;else delete l.sl;});fsPaint();break;}
    case 'uppick':{const i=+k;if((S.czFlag.layers||[])[i]){FS.sel='l'+i;FS.multi.clear();}fsPaint();break;}
    case 'updel':{const i=+k;FS.multi.clear();fsDo('Took a picture off the flag',f=>{const a2=f.layers||[];if(!a2[i]||a2[i].k!=='img')return;a2.splice(i,1);if(!a2.length)delete f.layers;});FS.sel='emb';fsPaint();break;}
    case 'add':if(!fsLay()||!FGL_KINDS[v]||v==='img')break;fsDo('Added a '+FGL_KINDS[v].toLowerCase(),f=>{const a2=f.layers||(f.layers=[]);if(a2.length>=FGL_MAX)return;a2.push(fglNew(v,safeColor(f.ec,'#F2C230')));FS.sel='l'+(a2.length-1);});FS.multi.clear();fsPaint();break;
    case 'up':case 'down':{FS.multi.clear();const i=+k,j=a==='up'?i-1:i+1;fsDo('Reordered the layers',f=>{const a2=f.layers;if(!a2||j<0||j>=a2.length)return;[a2[i],a2[j]]=[a2[j],a2[i]];});FS.sel='l'+j;fsPaint();break;}
    case 'dup':{FS.multi.clear();const i=+FS.sel.slice(1);if((S.czFlag.layers||[]).length>=FGL_MAX)break;fsDo('Duplicated layer '+(i+1),f=>{const c=clone(f.layers[i]);delete c.g;f.layers.splice(i+1,0,c);});FS.sel='l'+(i+1);fsPaint();break;}
    case 'alx':case 'aly':{const i=+FS.sel.slice(1);fsDo('Centred layer '+(i+1),f=>{const l=f.layers[i];if(a==='alx')l.x=50;else l.y=50;});fsPaint();break;}
    case 'discard':if(!czFlagDirty())break;if(fsPv){S.czFlag=JSON.parse(fsPv.base);FS.hist=[];FS.fut=[];fsPaint();toast(`Back to the flag of ${fsPv.name} as it flies.`);break;}if(fsAl){S.czFlag=JSON.parse(fsAl.base);FS.hist=[];FS.fut=[];fsPaint();toast('Back to the banner as it flies.');break;}S.czFlag=clone(S.nation.flag);S.czFlagBase=JSON.stringify(S.nation.flag);FS.hist=[];FS.fut=[];fsPaint();toast('Back to the flag you fly.');break;
    case 'hide':{const i=+k;fsDo((S.czFlag.layers[i].hd?'Showed':'Hid')+' layer '+(i+1),f=>{const l=f.layers[i];if(l.hd)delete l.hd;else l.hd=1;});fsPaint();break;}
    case 'split':{if(!fsLay())break;let moved=[];fsDo('Separated into layers',f=>{moved=fgSplit(f);});const FU={field:'the field',canton:'the canton',border:'the border',emblem:'the emblem'};
      if(moved.length){FS.sel='l'+(S.czFlag.layers.length-1);toast(`${cap1(list(moved.map(x=>FU[x])))} ${moved.length===1?'is':'are'} now layers of ${moved.length===1?'its':'their'} own.`);}else{FS.hist.pop();toast(`Nothing more to separate: a flag holds at most ${FGL_MAX} layers.`);}fsPaint();break;}
    case 'front':case 'back':{FS.multi.clear();const i=+FS.sel.slice(1);let j=i;fsDo(a==='front'?'Layer to the front':'Layer to the back',f=>{const a2=f.layers;if(!a2||!a2[i])return;const [l]=a2.splice(i,1);if(a==='front')a2.push(l);else a2.unshift(l);j=a==='front'?a2.length-1:0;});FS.sel='l'+j;fsPaint();break;}
    case 'flipx':case 'flipy':{const i=+FS.sel.slice(1),q=a==='flipx'?'fx':'fy';fsDo('Flipped layer '+(i+1),f=>{const l=f.layers[i];if(!l)return;if(l[q])delete l[q];else l[q]=1;});fsPaint();break;}
    case 'ldel':{FS.multi.clear();const i=+FS.sel.slice(1);fsDo('Deleted layer '+(i+1),f=>{f.layers.splice(i,1);if(!f.layers.length)delete f.layers;});FS.sel='emb';fsPaint();break;}
    case 'mirror':case 'rot4':case 'repeat':{if(!fsLay())break;const i=+FS.sel.slice(1),src=S.czFlag.layers&&S.czFlag.layers[i];if(!src)break;
      fsDo({mirror:'Mirrored',rot4:'Rotated × 4',repeat:'Repeated'}[a]+' layer '+(i+1),f=>{const a2=f.layers,l=a2[i],add=x=>{if(a2.length<FGL_MAX)a2.push(Object.assign({},l,x));};
        if(a==='mirror')add({x:100-l.x,r:-l.r});else if(a==='repeat')add({x:clamp(l.x+l.w*1.2,0,100)});else{const cx=50,cy=50,dx=(l.x-cx)*3,dy=(l.y-cy)*2;for(const t of [90,180,270]){const rad=t*Math.PI/180;add({x:cx+(dx*Math.cos(rad)-dy*Math.sin(rad))/3,y:cy+(dx*Math.sin(rad)+dy*Math.cos(rad))/2,r:((l.r+t+180)%360)-180});}}});
      if((S.czFlag.layers||[]).length>=FGL_MAX)toast(`A flag holds at most ${FGL_MAX} layers.`);fsPaint();break;}
  }
});
function fsColour(k,hex){const h=safeColor(hex,'');if(!h)return;fsDo({c0:'First colour',c1:'Second colour',c2:'Third colour',ec:'Emblem colour',cn:'Canton colour',cec:'Charge colour',bdc:'Border colour'}[k]||'Colour',f=>{if(/^c[012]$/.test(k))f.c[+k[1]]=h;else f[k]=h;});fsPaint();}
document.addEventListener('input',e=>{
  if(!FS.on)return;const t=e.target,k=t.dataset&&t.dataset.fstIn,col=t.dataset&&t.dataset.fstCol;
  if(t.dataset&&(t.dataset.fstScol||t.dataset.fstSw||t.dataset.fstQ)){const i=+(t.dataset.fstScol||t.dataset.fstSw||t.dataset.fstQ);
    fsDo(t.dataset.fstQ?'Quarter '+(i+1):'Stripe '+(i+1)+(t.dataset.fstSw?' width':' colour'),f=>{const n=f.sn;
      if(t.dataset.fstQ){if(Array.isArray(f.q4))f.q4[i]=String(t.value).toUpperCase();}
      else if(t.dataset.fstSw){f.sw=Array.isArray(f.sw)&&f.sw.length===n?f.sw:Array(n).fill(1);f.sw[i]=+t.value;}
      else{f.scs=Array.isArray(f.scs)&&f.scs.length===n?f.scs:Array.from({length:n},(_,j)=>j%2?f.c[1]:f.c[0]);f.scs[i]=String(t.value).toUpperCase();}});
    fsPaint('stage');return;}
  if(t.dataset&&t.dataset.fstMn){const key=t.dataset.fstMn,x=String(t.value).replace(/[<>"`\\{}]/g,'').slice(0,80);
    fsDo('What the flag means',f=>{const m=Object.assign({},f.mn||{});if(x.trim())m[key]=x;else delete m[key];if(Object.keys(m).length)f.mn=m;else delete f.mn;});return;}
  if(t.dataset&&t.dataset.fstTxt==='tx'){const had=!!S.czFlag.tx;fsDo('Words on the flag',f=>{const x=String(t.value).trim();if(x){f.tx=x;if(f.tf==='scr'){const q=scrForFlag(scrOf(S.nation),x);if(q)f.ts=q;}}else{for(const q of ['tx','tp','tc','tf','ts'])delete f[q];}});
    if(had!==!!S.czFlag.tx){const pos=t.selectionStart;fsPaint();const x=document.getElementById('fs-t-tx');if(x){x.focus();try{x.setSelectionRange(pos,pos);}catch(e){}}}else fsPaint('stage');return;}
  if(t.dataset&&t.dataset.fstEvery){const from=t.dataset.fstEvery,to=String(t.value).toUpperCase();if(from===to)return;fsDo('Changed a colour everywhere',f=>fsSwap(f,from,to));t.dataset.fstEvery=to;FS.pickC=to;fsPaint('stage');return;}
  if(t.dataset&&t.dataset.fstMc){const h=String(t.value).toUpperCase(),ix=fsSelIdx(S.czFlag);fsDo('Colour of '+ix.length+' layers',f=>{for(const i of ix)if(f.layers[i])f.layers[i].c=h;});fsPaint('stage');return;}
  if(t.dataset&&t.dataset.fstLc){const i=+FS.sel.slice(1),h=String(t.value).toUpperCase();fsDo('Layer '+(i+1)+' colour',f=>{const l=f.layers&&f.layers[i];if(l)l.c=h;});fsPaint('stage');return;}
  if(col){const h=String(t.value).toUpperCase();fsDo({c0:'First colour',c1:'Second colour',c2:'Third colour',ec:'Emblem colour',cn:'Canton colour',cec:'Charge colour',bdc:'Border colour'}[col]||'Colour',f=>{if(/^c[012]$/.test(col))f.c[+col[1]]=h;else f[col]=h;});fsPaint('stage');return;}
  if(!k)return;const v=+t.value;if(!Number.isFinite(v))return;
  if(k==='lo')fsDo('Layer opacity',f=>{const l=f.layers[+t.dataset.k];if(v>=100)delete l.o;else l.o=v/100;});
  else if(k==='ck')fsDo('Canton charges',f=>{f.ck=Math.round(v);});
  else if(k==='er')fsDo('Turned the emblem',f=>{if(v)f.er=Math.round(v);else delete f.er;});
  else if(k==='sn')fsDo('How many stripes',f=>{const m=Math.round(v);f.sn=m;if(f.sw)f.sw=Array.from({length:m},(_,i)=>f.sw[i]||1);if(f.scs)f.scs=Array.from({length:m},(_,i)=>f.scs[i]||(i%2?f.c[1]:f.c[0]));});
  else if(k==='ek')fsDo('How many',f=>{if(f.ea)f.ek=Math.round(v);else f.en=Math.round(v);});
  else if(k==='ex'||k==='ey')fsDo('Moved the emblem',f=>{const B=fsEmbBox(f);f.ex=k==='ex'?clamp(v,0,100):Math.round(B.x/3*10)/10;f.ey=k==='ey'?clamp(v,0,100):Math.round(B.y/2*10)/10;delete f.ep;});
  else if(k==='esc')fsDo('Emblem size',f=>{const s=clamp(v/100,.4,2.5);if(s===1)delete f.esc;else f.esc=s;});
  else if(/^l[xywhrbn]$/.test(k)){const i=+FS.sel.slice(1),key=k[1];fsDo('Layer '+(i+1)+' '+{x:'across',y:'down',w:'width',h:'height',r:'turn',b:'line',n:'points'}[key],f=>{const l=f.layers&&f.layers[i];if(l)l[key]=key==='n'?Math.round(v):v;});}
  const o=document.getElementById('fs-v-'+k);if(o)o.textContent=String(v);
  fsPaint('stage');
});
document.addEventListener('change',e=>{
  if(!FS.on)return;const t=e.target,s=t.dataset&&t.dataset.fstSel;if(t.dataset&&(t.dataset.fstCol||t.dataset.fstLc||t.dataset.fstScol||t.dataset.fstSw||t.dataset.fstQ||t.dataset.fstTxt||t.dataset.fstEvery||t.dataset.fstMc)){const id=t.id;fsPaint();if(id){const x=document.getElementById(id)||(t.dataset.fstEvery?document.getElementById('fs-ev-'+String(t.value).toUpperCase().slice(1)):null);if(x)x.focus({preventScroll:true});}return;}
  if(t.dataset&&t.dataset.fstLe){const i=+FS.sel.slice(1),v=t.value;if(!czHas(EMBLEMS,v)||v==='none'||(czU(v)&&!fgHeld(v)))return;fsDo('Layer '+(i+1)+' emblem',f=>{const l=f.layers&&f.layers[i];if(l)l.e=v;});fsPaint();return;}
  if(!s)return;const v=t.value;
  if(s==='see'){FS.see=cuHas(FS_SEE,v)?v:'pole';fsPaint('stage');return;}
  if(s==='remix'){if(v)fsRemix(v);return;}
  if(s==='whose'){prvFsWhoseSet(v,t);return;}
});
/* ── Flag Studio round four (2026-11-27): every colour, the fixes, the look-alike, the guide, zoom, picking a colour
   off the flag, copy and paste, groups and lining up ── */
const fsLum=h=>{const v=[1,3,5].map(i=>parseInt(safeColor(h,'#888888').slice(i,i+2),16)/255).map(u=>u<=.03928?u/12.92:Math.pow((u+.055)/1.055,2.4));return .2126*v[0]+.7152*v[1]+.0722*v[2];};
const fsCtr=(a,b)=>{const x=fsLum(a),y=fsLum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const fsMix=(h,to,t)=>{const a=safeColor(h,'#888888'),b=safeColor(to,'#000000'),c=i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0');return ('#'+c(1)+c(3)+c(5)).toUpperCase();};
/* the colours the flag draws, each with where it is used: {c, n uses, w: ['field', 'emblem', ...]} */
function fsColours(f){
  const m=new Map(),add=(c,w)=>{const h=safeColor(c,'');if(!h)return;const k=h.toUpperCase(),e=m.get(k)||{c:k,n:0,w:[]};e.n++;if(!e.w.includes(w))e.w.push(w);m.set(k,e);};
  if(f.sn>=2){const cs=Array.isArray(f.scs)&&f.scs.length===f.sn?f.scs:Array.from({length:f.sn},(_,i)=>i%2?f.c[1]:f.c[0]);cs.forEach(c=>add(c,'stripes'));}
  else if(Array.isArray(f.q4)&&f.q4.length===4)f.q4.forEach(c=>add(c,'quarters'));
  else{const k=(PATTERNS[f.p]||[])[1]||1;for(let i=0;i<Math.min(3,k);i++)add(f.c[i],'field');if(FG_C4P.has(f.p))add(safeColor(f.c4,FG_C4D),'field');}
  if(f.e!=='none'&&!f.ar)add(safeColor(f.ec,'#F2C230'),'emblem');
  if(f.cn){add(f.cn,'canton');add(safeColor(f.cec,'#FFFFFF'),'canton');}
  if(f.bd)add(safeColor(f.bdc,safeColor(f.c4,'#C9961A')),'border');
  if(f.tx)add(safeColor(f.tc,'#FFFFFF'),'words');
  for(const l of f.layers||[])if(!l.hd&&l.k!=='img')add(l.c,'layers');
  return [...m.values()];
}
/* one colour becomes another everywhere it is used, defaults included */
function fsSwap(f,from,to){
  const A=String(from).toUpperCase(),B=safeColor(to,'').toUpperCase();if(!B||A===B)return;const r=c=>typeof c==='string'&&c.toUpperCase()===A?B:c;
  const D={cec:f.cn?'#FFFFFF':'',tc:f.tx?'#FFFFFF':'',bdc:f.bd?safeColor(f.c4,'#C9961A'):'',c4:FG_C4P.has(f.p)?FG_C4D:''};
  for(const k of Object.keys(D))if(!f[k]&&D[k]&&D[k].toUpperCase()===A)f[k]=B;
  f.c=f.c.map(r);for(const k of ['ec','cn','cec','bdc','tc','c4'])if(f[k])f[k]=r(f[k]);
  if(Array.isArray(f.scs))f.scs=f.scs.map(r);if(Array.isArray(f.q4))f.q4=f.q4.map(r);
  for(const l of f.layers||[])l.c=r(l.c);
  if(f.mn&&f.mn[A]){if(!f.mn[B])f.mn[B]=f.mn[A];delete f.mn[A];}
}
/* the check's one-click fixes */
function fsFix(v){
  const f=S.czFlag;if(!f)return;
  if(v==='mean'){FS.tab='mean';FS.guide=-1;fsMeanAsk(false);fsPaint();return;}
  if(v==='alike'){const A=FS.alike;if(!A)return;FS.cmpN=FS.cmpN&&FS.cmpN.id===A.id?null:{id:A.id,nm:'The flag of '+A.nm,f:A.f};FS.cmp=-1;fsPaint('stage');return;}
  const lab={merge:'Merged two colours',contrast:'Set the colours apart',emb:'An emblem colour that shows',tinct:'Darkened the second colour',words:'Removed the words',tiny:'A bigger emblem'}[v];if(!lab)return;
  fsDo(lab,g=>{
    if(v==='merge'){const C=fsColours(g),rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));let best=null;
      for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a=rgb(C[i].c),b=rgb(C[j].c),d=(a[0]-b[0])**2*2+(a[1]-b[1])**2*4+(a[2]-b[2])**2*3;if(!best||d<best[0])best=[d,C[i],C[j]];}
      if(best){const [,a,b]=best,keep=a.n>=b.n?a:b,drop=keep===a?b:a;fsSwap(g,drop.c,keep.c);}}
    else if(v==='contrast'||v==='tinct'){const dark=v==='tinct'||fsLum(g.c[0])>.35;let c=g.c[1];for(let t=.2;t<=1&&fsCtr(g.c[0],c)<(v==='tinct'?3:2.5);t+=.15)c=fsMix(g.c[1],dark?'#000000':'#FFFFFF',Math.min(1,t));g.c[1]=c;}
    else if(v==='emb'){
      /* the colour that is lost along the least of the emblem's edge and, among those, stands out most */
      const by=FSR.by||[[g.c[0],1]],T=by.reduce((t,q)=>t+q[1],0)||1,C=[g.c[1],g.c[2],'#FFFFFF','#111111','#F2C230','#C8102E','#1D4E9E'].map(c=>safeColor(c,'#FFFFFF')).map(c=>({c,l:fsLostTo(by,c),m:by.reduce((t,q)=>t+fsCtr(c,q[0])*q[1],0)/T}));
      g.ec=C.reduce((a,b)=>b.l<a.l-.02||(b.l<=a.l+.02&&b.m>a.m)?b:a).c.toUpperCase();}
    else if(v==='words'){for(const q of ['tx','tp','tc','tf','ts'])delete g[q];}
    else if(v==='tiny'){if(g.es==='s')delete g.es;if((g.esc||1)<.6)delete g.esc;if(g.ea&&(g.ek||6)>12)g.ek=8;}
  });
  fsPaint();
}
/* a flag drawn at w by h, as its pixels (null where the browser will not) */
function fsPix(f,w,h){return new Promise(res=>{
  let svg='';try{svg=flagSVG(f,'').replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" ');}catch(e){res(null);return;}
  const img=new Image();img.onload=()=>{try{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d');x.drawImage(img,0,0,w,h);res(x.getImageData(0,0,w,h).data);}catch(e){res(null);}};
  img.onerror=()=>res(null);img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);});
}
/* ── what stands round the emblem. The check used to take the flag's first colour for it, wherever the emblem stood: a red star on
   the white of a red, white and red flag "barely showed". Now the flag is drawn with its emblem in two colours: the pixels that
   differ are the emblem, and the first others beside them are what it has to stand out from, be that a stripe, a canton, a
   layer, or a disc or outline of its own. FSR.by keeps those colours with how much of the edge each takes; they hold whatever
   colour the emblem has, so changing only that is judged at once. ── */
const FSR={key:'',tm:0,run:0,by:null},FS_LOST=.35;
const fsLostTo=(by,c)=>{let n=0,t=0;for(const [b,k] of by){t+=k;if(fsCtr(c,b)<1.6)n+=k;}return t?n/t:0;};
const fsEmbLost=f=>f.e!=='none'&&!f.ar&&!!FSR.by&&fsLostTo(FSR.by,safeColor(f.ec,'#F2C230'))>=FS_LOST;
async function fsAround(f){
  if(f.e==='none'||f.ar)return null;
  const g=clone(f),W=300,H=200;for(const k of ['tx','tp','tc','tf','fb','esh'])delete g[k];
  const [a,b]=await Promise.all(['#FF00FF','#00FF00'].map(ec=>fsPix(Object.assign({},g,{ec}),W,H)));if(!a||!b)return null;
  const own=i=>Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]),by=new Map();
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    if(own((y*W+x)*4)<450)continue;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])for(let s=1;s<=3;s++){
      const X=x+dx*s,Y=y+dy*s;if(X<0||Y<0||X>=W||Y>=H)break;const j=(Y*W+X)*4,o=own(j);if(o>=450||a[j+3]<250)break;if(o>30)continue;
      const c='#'+[0,1,2].map(q=>Math.min(255,(a[j+q]>>3)*8+4).toString(16).padStart(2,'0')).join('');by.set(c,(by.get(c)||0)+1);break;}}
  return by.size?[...by]:null;
}
function fsAroundSoon(){
  if(!FS.on||!S.czFlag)return;const k=fsAlikeKey(Object.assign({},S.czFlag,{ec:'',tx:'',fb:'',esh:''}));if(k===FSR.key)return;FSR.key=k;clearTimeout(FSR.tm);
  FSR.tm=setTimeout(async()=>{
    const run=++FSR.run,by=await fsAround(S.czFlag||{e:'none'});if(run!==FSR.run||!FS.on||!S.czFlag||!FSR.key)return;
    const was=fsEmbLost(S.czFlag);FSR.by=by;if(was!==fsEmbLost(S.czFlag))fsPaint('stage');
  },120);
}
/* ── the look-alike: the draft against the region's flags, drawn small and compared pixel by pixel ── */
const FSA={sig:new Map(),tm:0,key:'',run:0};
const fsAlikeKey=f=>{try{return JSON.stringify(f);}catch(e){return '';}};
function fsSig(f){
  const k=fsAlikeKey(f);if(FSA.sig.has(k))return Promise.resolve(FSA.sig.get(k));
  return fsPix(f,30,20).then(v=>{if(FSA.sig.size>300)FSA.sig.delete(FSA.sig.keys().next().value);FSA.sig.set(k,v);return v;});
}
/* the share of pixels of about the same colour */
function fsSame(a,b){if(!a||!b||a.length!==b.length)return 0;let n=0,t=0;for(let i=0;i<a.length;i+=4){t++;if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])<=60)n++;}return t?n/t:0;}
const FS_ALIKE=.88;
function fsAlikeOthers(){let T;try{T=territory();}catch(e){return [];}const me=S.nation;return T&&T.list?T.list.filter(x=>x&&x.n&&x.n!==me&&!x.me&&!x.hid&&x.n.flag&&x.id).slice(0,60):[];}
function fsAlikeSoon(){
  if(!FS.on||!S.czFlag||fsAl)return;const k=fsAlikeKey(S.czFlag);if(k===FSA.key)return;FSA.key=k;clearTimeout(FSA.tm);
  FSA.tm=setTimeout(async()=>{
    const run=++FSA.run,f=clone(S.czFlag),me=await fsSig(f);if(run!==FSA.run||!me)return;
    let best=null;for(const x of fsAlikeOthers()){let g;try{g=flagNorm(clone(x.n.flag));}catch(e){continue;}const sg=await fsSig(g);if(run!==FSA.run)return;const v=fsSame(me,sg);if(v>=FS_ALIKE&&(!best||v>best.v))best={id:x.id,nm:x.n.name,f:g,v};}
    const was=FS.alike;FS.alike=best?Object.assign(best,{k}):null;
    if(FS.cmpN&&(!best||FS.cmpN.id!==best.id))FS.cmpN=null;
    if(FS.on&&(!!was!==!!best||was&&best&&(was.id!==best.id||was.k!==best.k)))fsPaint('stage');
  },450);
}
/* ── colours to start from (the guide, and Surprise me) ── */
const FS_PALS=[['Royal',['#C8102E','#FFFFFF','#152450']],['Lagoon',['#0F6E67','#F2C230','#FFFFFF']],['Ember',['#111111','#C8102E','#F2C230']],['Meadow',['#1B7F3B','#FFFFFF','#E86A10']],['Regal',['#5B2A6B','#F2C230','#FFFFFF']],['Harbour',['#2D3E6B','#7FA7C9','#FFFFFF']],['Old earth',['#7A2E2E','#E8D5A8','#1D3A2E']]];
/* ── a first flag in five steps ── */
const FS_GUIDE=[['Start from a tradition','Pick a starting point from the world’s flags, or keep the flag you have and go on.'],['Choose your colours','Two or three colours that stand apart are easiest to recognise.'],['Pick an emblem','One simple emblem, or none: it must still read when the flag is small.'],['Check it','The check looks for what vexillologists warn about. Fix what it finds with one click.'],['Fly it','Raise your new flag, or keep it as a version to come back to.']];
const fsGuideLS=()=>'edictum.fsguide.'+(S.uid||'local');
function fsGuideOffer(n){
  if(FS.guide>=0||(Array.isArray(n.fgH)&&n.fgH.length)||(Array.isArray(n.fgV)&&n.fgV.length))return '';
  try{if(localStorage.getItem(fsGuideLS()))return '';}catch(e){}
  return `<div class="fs-goff"><span>New to flag design?</span><button type="button" class="cst-b cst-pri" data-fst="guide">✦ Guide me in five steps</button><button type="button" class="linkish small" data-fst="gno">No thanks</button></div>`;
}
function fsGuideHTML(n,f){
  const i=clamp(FS.guide,0,4),[h,d]=FS_GUIDE[i];let body='';
  if(i===0)body=`<div class="fs-gtrads">${Object.entries(FS_TRAD).map(([k,t])=>`<button type="button" class="cst-b cst-out fs-gtr" data-fst="trad" data-v="${k}">${flagSVG(t.f,'')}<span>${esc(t.nm)}</span></button>`).join('')}</div>`;
  else if(i===1)body=`<div class="cst-seg">${FS_PALS.map(([nm,c],j)=>`<button type="button" class="cst-b cst-out" data-fst="gpal" data-v="${j}">${c.map(x=>`<i class="cst-dot" style="background:${x}"></i>`).join('')}${esc(nm)}</button>`).join('')}</div>
    <div class="cst-grid">${['First','Second','Third'].map((l,j)=>`<label for="fs-g-c${j}">${l} colour</label><input type="color" id="fs-g-c${j}" data-fst-col="c${j}" value="${safeColor(f.c[j],'#FFFFFF').toLowerCase()}">`).join('')}</div>`;
  else if(i===2)body=fsEmbTiles(f)+(f.e!=='none'?fsSeg('Size','es',[['s','Small'],['','Usual'],['l','Large']],f.es||''):'');
  else if(i===3){const C=fsCheck(f);body=`<ul class="fs-gchk">${C.map(p=>`<li class="${p.ok?'ok':'w'}">${p.ok?'✓':'!'} ${esc(p.t)}${p.fx?` <button type="button" class="fs-fix" data-fst="fix" data-v="${esc(p.fx)}">${esc(p.fl||'Fix it')}</button>`:''}</li>`).join('')}</ul><figure class="fs-gtiny">${fsUses(f).tiny}<figcaption class="hint">How it looks at 16 pixels</figcaption></figure>`;}
  else body=`<div class="fs-gfly">${flagSVG(f,'Your flag')}</div><div class="cst-seg"><button type="button" class="cst-b cst-pri" data-fst="save">Save flag</button><button type="button" class="cst-b cst-out" data-fst="vsave">Keep it as a version</button></div>`;
  return `<div class="fs-guide" role="region" aria-label="Guided design"><p class="fs-gstep">Step ${i+1} of ${FS_GUIDE.length}</p><ol class="fs-gdots" aria-hidden="true">${FS_GUIDE.map((x,j)=>`<li class="${j<i?'done':j===i?'on':''}"></li>`).join('')}</ol><h3 class="fs-gh">${esc(h)}</h3><p class="hint">${esc(d)}</p>${body}
  <div class="fs-gnav"><button type="button" class="cst-b cst-out" data-fst="gback"${i?'':' disabled'}>← Back</button>${i<FS_GUIDE.length-1?'<button type="button" class="cst-b cst-pri" id="fs-gnext" data-fst="gnext">Next →</button>':''}<button type="button" class="linkish small" data-fst="gquit">Leave the guide</button></div></div>`;
}
function fsGuideDone(){FS.guide=-1;try{localStorage.setItem(fsGuideLS(),'1');}catch(e){}}
/* ── the shortcuts ── */
const FS_KEYS=[['Ctrl+Z','Undo'],['Ctrl+Y or Ctrl+Shift+Z','Redo'],['Arrow keys','Move what is picked 1%'],['Shift+arrow keys','Move it 5%'],['Alt while dragging','Place freely, without snapping'],['Shift+click','Pick several layers'],['Ctrl+A','Pick every layer'],['Ctrl+C, Ctrl+V','Copy and paste layers'],['Ctrl+D','Duplicate'],['Delete','Delete the picked layers'],['Ctrl+G','Group the picked layers'],['Ctrl+Shift+G','Ungroup them'],['+ and −','Zoom in and out'],['0','Back to 100%'],['I','Pick a colour from the flag'],['?','Show or hide this list'],['Esc','Close this list, or the Studio']];
function fsKeysHTML(){return `<div class="fs-keys" role="dialog" aria-label="Keyboard shortcuts"><div class="fs-keys-h"><b>Keyboard shortcuts</b><button type="button" class="cst-ic" data-fst="keys" aria-label="Close the shortcuts">✕</button></div><dl>${FS_KEYS.map(([k,v])=>`<dt><kbd>${esc(k)}</kbd></dt><dd>${esc(v)}</dd>`).join('')}</dl><p class="hint">On a Mac, Cmd works as Ctrl.</p></div>`;}
/* ── zoom: buttons, Ctrl and the wheel, two fingers; a zoomed flag scrolls, or drags by its empty parts ── */
const FS_Z=[1,1.5,2,3,4];
function fsZoomTo(z){
  const cv=document.getElementById('fs-cv'),rx=cv?(cv.scrollLeft+cv.clientWidth/2)/Math.max(1,cv.scrollWidth):.5,ry=cv?(cv.scrollTop+cv.clientHeight/2)/Math.max(1,cv.scrollHeight):.5;
  FS.zoom=Math.round(clamp(z,1,4)*100)/100;
  const row=document.querySelector('#fg-st .fs-flagrow');
  if(!cv||!row){fsPaint('stage');return;}
  row.style.width=FS.zoom>1?`calc(var(--fw) * ${FS.zoom})`:'';cv.classList.toggle('fs-zoomed',FS.zoom>1);
  const zv=document.getElementById('fs-z0');if(zv)zv.textContent=Math.round(FS.zoom*100)+'%';
  const zo=document.getElementById('fs-zout'),zi=document.getElementById('fs-zin');if(zo)zo.disabled=FS.zoom<=1;if(zi)zi.disabled=FS.zoom>=4;
  cv.scrollLeft=rx*cv.scrollWidth-cv.clientWidth/2;cv.scrollTop=ry*cv.scrollHeight-cv.clientHeight/2;
}
const fsZoomStep=d=>{const z=FS.zoom||1;fsZoomTo(d>0?(FS_Z.find(x=>x>z+.01)||4):([...FS_Z].reverse().find(x=>x<z-.01)||1));};
ZWHEEL.push(['#fg-st',e=>{if(!FS.on||!(e.ctrlKey||e.metaKey))return;const cv=e.target.closest&&e.target.closest('#fs-cv');if(!cv||FS.see!=='pole')return;e.preventDefault();fsZoomTo((FS.zoom||1)*(e.deltaY<0?1.12:1/1.12));}]);
const FSP=new Map();let FSPZ=null;
/* ── a colour off the flag: what is drawn under the pointer, its fill (or its line) ── */
function fsDropAt(e){
  const ov=document.querySelector('#fg-st .cst-ov');if(ov)ov.classList.add('fs-pe0');let el=null;try{el=document.elementFromPoint(e.clientX,e.clientY);}catch(x){}if(ov)ov.classList.remove('fs-pe0');
  let c='';for(let x=el;x&&x.id!=='fs-cv'&&!c;x=x.parentElement){if(!x.getAttribute)continue;const fl=x.getAttribute('fill'),st=x.getAttribute('stroke');c=safeColor(fl&&fl!=='none'?fl:'','')||safeColor(st&&st!=='none'?st:'','');}
  FS.drop=false;
  if(!c){toast('No colour there. Click a part of the flag.');fsPaint('stage');return;}
  c=c.toUpperCase();FS.pickC=c;FS.tab='colour';FS.guide=-1;fsPaint();
  const inp=document.getElementById('fs-ev-'+c.slice(1));if(inp){inp.scrollIntoView({block:'nearest'});inp.focus({preventScroll:true});}
  toast(`Picked ${c}. Change it under Every colour to change it everywhere.`);
}
/* ── copy, paste, style, groups, lining up ── */
function fsCopy(){const f=S.czFlag,ix=fsSelIdx(f);if(!ix.length){toast('Pick a layer to copy.');return;}FS.clip=ix.map(i=>clone(f.layers[i]));toast(ix.length===1?'Layer copied.':`${ix.length} layers copied.`);fsPaint();}
function fsPaste(){
  const f=S.czFlag,C=FS.clip;if(!C||!C.length||!fsLay())return;const room=FGL_MAX-(f.layers||[]).length;if(room<=0){toast(`A flag holds at most ${FGL_MAX} layers.`);return;}
  let first=-1,n=0;fsDo('Pasted '+(C.length===1?'a layer':C.length+' layers'),g=>{const L=g.layers||(g.layers=[]),gmax=L.reduce((m,l)=>Math.max(m,l.g||0),0),map={};first=L.length;
    for(const l of C.slice(0,room)){const c=clone(l);c.x=clamp(c.x+3,0,100);c.y=clamp(c.y+3,0,100);if(c.g){map[c.g]=map[c.g]||Math.min(99,gmax+Object.keys(map).length+1);c.g=map[c.g];}L.push(c);n++;}});
  FS.multi.clear();for(let i=first;i<first+n;i++)FS.multi.add('l'+i);FS.sel='l'+(first+n-1);if(FS.multi.size<2)FS.multi.clear();
  if(n<C.length)toast(`Only ${n} fit: a flag holds at most ${FGL_MAX} layers.`);fsPaint();
}
function fsCopyStyle(){const f=S.czFlag,l=(f.layers||[])[fsLI(FS.sel)];if(!l){toast('Pick a layer to copy its style.');return;}FS.styl={c:l.c,...(l.o?{o:l.o}:{}),...(l.b?{b:l.b}:{})};toast('Style copied: its colour'+(l.o?', see-through':'')+(l.b?' and line':'')+'.');fsPaint();}
function fsPasteStyle(){const f=S.czFlag,ix=fsSelIdx(f),Y=FS.styl;if(!Y||!ix.length)return;fsDo('Pasted a style',g=>{for(const i of ix){const l=g.layers[i];if(!l)continue;l.c=Y.c;if(Y.o)l.o=Y.o;else delete l.o;if(Y.b&&FGL_LINE[l.k])l.b=Y.b;}});fsPaint();}
function fsGroup(on){
  const f=S.czFlag,ix=fsSelIdx(f);if(on&&ix.length<2){toast('Shift-click two or more layers to group them.');return;}
  const L=f.layers||[],gs=new Set(ix.map(i=>L[i].g).filter(Boolean));if(!on&&!gs.size)return;
  fsDo(on?'Grouped '+ix.length+' layers':'Ungrouped',g=>{const A=g.layers;if(on){const used=new Set(A.map(l=>l.g).filter(Boolean));let id=1;while(used.has(id)&&id<99)id++;for(const i of ix)A[i].g=id;}else for(const l of A)if(gs.has(l.g))delete l.g;});
  if(!on){FS.multi.clear();}else{FS.multi.clear();for(const i of ix)FS.multi.add('l'+i);}fsPaint();
}
function fsLineUp(how){
  const f=S.czFlag,ix=fsSelIdx(f);if(ix.length<2)return;const L=f.layers,X=i=>[L[i].x-L[i].w/2,L[i].x+L[i].w/2],Y=i=>[L[i].y-L[i].h/2,L[i].y+L[i].h/2];
  const lab={l:'left edges',cx:'centres across',r:'right edges',t:'tops',cy:'centres down',b:'bottoms'}[how];if(!lab)return;
  const xl=Math.min(...ix.map(i=>X(i)[0])),xr=Math.max(...ix.map(i=>X(i)[1])),yt=Math.min(...ix.map(i=>Y(i)[0])),yb=Math.max(...ix.map(i=>Y(i)[1]));
  fsDo('Lined up the '+lab,g=>{for(const i of ix){const l=g.layers[i];if(how==='l')l.x=xl+l.w/2;else if(how==='r')l.x=xr-l.w/2;else if(how==='cx')l.x=(xl+xr)/2;else if(how==='t')l.y=yt+l.h/2;else if(how==='b')l.y=yb-l.h/2;else l.y=(yt+yb)/2;l.x=Math.round(clamp(l.x,0,100)*10)/10;l.y=Math.round(clamp(l.y,0,100)*10)/10;}});fsPaint();
}
function fsSpread(ax){
  const f=S.czFlag,ix=fsSelIdx(f);if(ix.length<3)return;const k=ax==='y'?'y':'x',o=ix.slice().sort((a,b)=>f.layers[a][k]-f.layers[b][k]),a=f.layers[o[0]][k],b=f.layers[o[o.length-1]][k];
  fsDo(ax==='y'?'Spaced them evenly down':'Spaced them evenly across',g=>{o.forEach((i,j)=>{g.layers[i][k]=Math.round((a+(b-a)*j/(o.length-1))*10)/10;});});fsPaint();
}
function fsDelSel(){
  const f=S.czFlag,ix=fsSelIdx(f);if(!ix.length)return;if(ix.some(i=>FS.lock['l'+i])){toast('A locked layer stays. Unlock it in Layers first.');return;}
  fsDo(ix.length===1?'Deleted layer '+(ix[0]+1):'Deleted '+ix.length+' layers',g=>{for(const i of ix.slice().sort((a,b)=>b-a))g.layers.splice(i,1);if(!g.layers.length)delete g.layers;});
  FS.multi.clear();FS.sel='emb';fsPaint();
}
/* the flags a nation has flown, in the museum */
function fsHistHTML(x){const n=x&&x.n,H=n&&Array.isArray(n.fgH)?n.fgH:[];if(!n||n.npc||!H.length)return '';
  return `<section class="section"><h2 class="h2">Flags of ${esc(n.name)}</h2><p class="hint">Every flag the nation has flown, newest first.</p><div class="fs-hist fs-hist-m"><figure class="fs-hfig">${flagSVG(n.flag,'')}<figcaption><b>Flying now</b>${H.length?', since '+esc(fmtDate(H[H.length-1].b)):''}</figcaption></figure>${H.slice().reverse().map(h=>`<figure class="fs-hfig">${flagSVG(flagNorm(h.f),'')}<figcaption>${esc(h.a?fmtDate(h.a):'From the founding')} – ${esc(fmtDate(h.b))}</figcaption></figure>`).join('')}</div></section>`;}
NORM_HOOKS.push((n,d)=>{const h=Array.isArray(d&&d.fgH)?d.fgH.filter(x=>x&&typeof x==='object'&&x.f&&typeof x.f==='object').slice(-12).map(x=>({a:Math.max(0,+x.a||0),b:Math.max(0,+x.b||0),f:flagNorm(x.f)})):[];if(h.length)n.fgH=h;else delete n.fgH;});
NORM_HOOKS.push((n,d)=>{const v=Array.isArray(d&&d.fgV)?d.fgV.filter(x=>x&&typeof x==='object'&&x.f&&typeof x.f==='object').slice(-FSV_MAX).map(x=>({nm:String(x.nm||'Version').replace(/[<>]/g,'').slice(0,40),t:Math.max(0,+x.t||0),f:flagNorm(x.f)})):[];if(v.length)n.fgV=v;else delete n.fgV;});

/* ── the Arms Studio: the coat of arms on one screen, beside the Customise designer (which stays) ──
   It edits a draft of the arms (AS.d) and Save keeps it the way the designer does (czSave). Parts and an inspector on
   the left, the full achievement with its blazon in the middle, tabs on the right, and the arms in use below. */
const AS={on:false,d:null,hist:[],fut:[],tab:'shield',full:true,check:true,see:'page',sel:'ch',lock:{},drag:null,opener:null};
const AS_SEE={page:'On the nation page',note:'On a banknote',coin:'On a coin',passport:'On the passport',city:'As a city crest',tiny:'At 32 pixels'};
const asN=()=>S.nation;
const asHas=id=>!id||!UNLOCKS[id]||UNLOCKS[id].src==='free'||czMine().has(id);
function asDo(label,f){const now=Date.now(),last=AS.hist[AS.hist.length-1],snap=JSON.stringify(AS.d);if(!(last&&last.l===label&&now-last.t<900))AS.hist.push({l:label,d:snap,t:now});else last.t=now;if(AS.hist.length>80)AS.hist.shift();AS.fut=[];f(AS.d);}
function asUndo(){const h=AS.hist.pop();if(!h)return;AS.fut.push({l:h.l,d:JSON.stringify(AS.d)});AS.d=JSON.parse(h.d);asPaint();}
function asRedo(){const h=AS.fut.pop();if(!h)return;AS.hist.push({l:h.l,d:JSON.stringify(AS.d),t:0});AS.d=JSON.parse(h.d);asPaint();}
function asOpen(){
  const n=asN();if(!n)return;semLoad();AS.d=clone(cz(n).a||czDefaultArms(n,1));Object.assign(AS,{on:true,hist:[],fut:[],opener:document.activeElement});
  let el=document.getElementById('ar-st');if(!el){el=document.createElement('div');el.id='ar-st';el.className='cst ast';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Arms Studio');document.body.appendChild(el);}
  el.hidden=false;document.documentElement.classList.add('cst-on');asPaint();requestAnimationFrame(()=>{const b=document.getElementById('as-close');if(b)b.focus({preventScroll:true});});
}
function asClose(){AS.on=false;const el=document.getElementById('ar-st');if(el){el.hidden=true;el.innerHTML='';}document.documentElement.classList.remove('cst-on');render();const o=AS.opener;if(o&&o.isConnected)o.focus({preventScroll:true});}
const asDirty=()=>!!(AS.d&&S.nation&&JSON.stringify(czCleanArms(AS.d))!==JSON.stringify(czCleanArms(cz(S.nation).a||czDefaultArms(S.nation,1))));
function asSave(){
  const n=asN(),a=czCleanArms(Object.assign({},AS.d,AS.d.su==='animal'||AS.d.su2==='animal'?{san:n.animal||''}:{}));if(!a)return;
  if(!asDirty()){toast('Your arms are already as they are here.');return;}
  czSave(o=>{o.a=a;},'the coat of arms',true);AS.d=clone(a);AS.hist=[];AS.fut=[];toast('Your coat of arms is saved.');asPaint();
}
/* ── heraldry's rules, as a check ── */
function asCheck(a){
  const out=[],M=t=>!!CZ_METAL[t],Fu=t=>!!CZ_FUR[t],nm=t=>CZ_TINCT[t][0],ground=a.or&&a.or!=='bordure'&&a.or!=='chief'?a.ot:a.t[0];
  /* the charges, the ordinary and the charge in chief, read from what really lies under them (agCheck, 17 December
     2026); the rules below, on the field's first tincture, only where the page cannot draw that */
  let ag=null;if(typeof agCheck==='function')try{ag=agCheck(a);}catch(e){ag=null;}
  if(ag)out.push(...ag);else{
  if(a.c){const fur=Fu(a.ct)||Fu(ground),ok=fur||M(a.ct)!==M(ground);out.push(ok?{ok:1,t:fur?'A fur sits on metal or colour: the charges stand out':`${M(a.ct)?'Metal on colour':'Colour on metal'}: the charges stand out`}:{t:`${nm(a.ct)} on ${nm(ground)}: put metal on colour or colour on metal`});}
  if(a.or&&!Fu(a.ot)&&!Fu(a.t[0])&&M(a.ot)===M(a.t[0]))out.push({t:`The ${CZ_ORD[a.or].replace(/^an? /,'')} and the field are both ${M(a.ot)?'metals':'colours'}`});
  if(a.c2&&a.or==='chief'&&!Fu(a.ct2)&&!Fu(a.ot)&&M(a.ct2)===M(a.ot))out.push({t:'The charge in chief does not stand out on the chief'});}
  if(a.cq&&a.cqc&&!Fu(a.cqct||'or')&&!Fu(a.cqt||'ermine')&&M(a.cqct||'or')===M(a.cqt||'ermine'))out.push({t:`The charge on the ${CZ_CQ[a.cq][0].toLowerCase()} does not stand out on it`});
  const used=new Set([a.t[0]].concat(a.d!=='plain'?[a.t[1]]:[],a.or?[a.ot]:[],a.c?[a.ct]:[],a.c&&Array.isArray(a.cx)?a.cx.filter(Boolean):[],a.c2?[a.ct2]:[],a.sm?[a.smt||'or']:[],a.cq?[a.cqt||'ermine']:[],a.cq&&a.cqc?[a.cqct||'or']:[]));
  out.push(used.size<=4?{ok:1,t:`${used.size} tincture${used.size===1?'':'s'}: simple and strong`}:{t:`${used.size} tinctures: good arms use three or four`});
  return out;
}
/* ── the arms in use ── */
function asUses(n,a){const sh=czArmsSVG(a,{shield:1}),nest=(x,y,w,h)=>cuNest(sh,x,y,w,h);
  return {page:czArmsSVG(a,{full:1,motto:a.m?(a.mt||n.motto||''):'',scr:scrFor(n,'arms')}),
    note:`<svg viewBox="0 0 160 80"><rect width="160" height="80" rx="4" fill="#1D6A5C"/><ellipse cx="120" cy="40" rx="26" ry="30" fill="#E7F1EC"/>${nest(104,18,32,44)}<text x="12" y="26" font-family="Cinzel,serif" font-size="11" fill="#F4E9C8">100</text></svg>`,
    coin:`<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="38" fill="#E2B13C"/><circle cx="40" cy="40" r="30" fill="#D3DADC"/>${nest(26,20,28,40)}</svg>`,
    passport:`<svg viewBox="0 0 60 84"><rect width="60" height="84" rx="4" fill="#6B1D2A"/><g opacity=".9">${nest(16,22,28,38)}</g><text x="30" y="74" text-anchor="middle" font-family="Cinzel,serif" font-size="6" fill="#D9B45A">PASSPORT</text></svg>`,
    city:`<svg viewBox="0 0 80 80"><rect width="80" height="80" rx="8" fill="#EFE8D8"/>${nest(20,8,40,56)}<text x="40" y="76" text-anchor="middle" font-family="Cinzel,serif" font-size="6" fill="#555">CAPITAL</text></svg>`,
    tiny:`<svg viewBox="0 0 80 80"><rect width="80" height="80" fill="#F4F4F0"/>${nest(30,26,20,26)}<text x="40" y="70" text-anchor="middle" font-size="8" fill="#555">32 px</text></svg>`};}
/* ── painting ── */
function asBar(n,a){
  const b=(k,l,on,t)=>`<button type="button" class="cst-b${on?' on':''}" data-ars="${k}"${on!=null?` aria-pressed="${!!on}"`:''}${t?` title="${esc(t)}"`:''}>${l}</button>`;
  return `<div class="cst-bar"><h2 class="cst-h">Arms Studio</h2>
  <div class="cst-g">${b('undo','↶ Undo',null,'Undo (Ctrl+Z)').replace('<button',AS.hist.length?'<button':'<button disabled')}${b('redo','↷ Redo',null,'Redo (Ctrl+Y)').replace('<button',AS.fut.length?'<button':'<button disabled')}</div>
  <div class="cst-g">${b('check','Heraldry check',AS.check)}${b('full','Full achievement',AS.full)}</div>
  <label class="cst-g cst-sel"><span>See it</span><select data-ars-sel="see">${Object.entries(AS_SEE).map(([k,l])=>`<option value="${k}"${AS.see===k?' selected':''}>${l}</option>`).join('')}</select></label>
  <span class="cst-sp"></span>
  <div class="cst-g">${b('surprise','🎲 Surprise me',null,'New arms from your nation’s seed')}${b('svg','Export SVG')}${b('png','PNG')}</div>
  <div class="cst-g"><button type="button" class="cst-b" data-ars="discard"${asDirty()?'':' disabled'}>Discard</button><button type="button" class="cst-b cst-pri" id="as-save" data-ars="save">Save arms</button><button type="button" class="cst-b" id="as-close" data-ars="close" aria-label="Close the Arms Studio">✕</button></div></div>`;
}
const AS_PARTS=[['m','Motto'],['su','Supporters'],['cr','Crest'],['mn','Mantling'],['cm','Compartment'],['cq','Canton or inescutcheon'],['c2','Charge in chief'],['ch','Charges'],['sm','Semé'],['or','Ordinary'],['fd','Field']];
function asLeft(n,a){
  const on={m:!!a.m,su:!!a.su,cr:!!a.cr,mn:!!a.mn,cm:!!a.cm,cq:!!a.cq,c2:!!a.c2,ch:!!a.c,sm:!!a.sm,or:!!a.or,fd:true},lw=(ln,x)=>ln&&czLnOk(x)?' '+CZ_LN[ln].toLowerCase():'';
  const nm={ch:a.c?'Charges · '+(a.cn>1?a.cn+' × ':'')+UNLOCKS[a.c].n:'Charges (none)',or:a.or?'Ordinary · '+CZ_ORD[a.or].replace(/^an? /,'')+lw(a.lo,a.or):'Ordinary (none)',fd:'Field · '+CZ_DIVS[a.d].toLowerCase()+lw(a.ln,a.d),c2:a.c2?'In chief · '+UNLOCKS[a.c2].n:'Charge in chief (none)',
    cq:a.cq?CZ_CQ[a.cq][0]+(a.cqc&&czU(a.cqc)?' · '+UNLOCKS[a.cqc].n:''):'Canton or inescutcheon (none)',sm:a.sm&&czU(a.sm)?'Semé · '+UNLOCKS[a.sm].n:'Semé (none)'};
  const rows=AS_PARTS.map(([k,l])=>`<div class="cst-lay as-lay${AS.sel===k?' sel':''}">${k==='fd'?'<span></span>':`<button type="button" class="cst-ic" data-ars="tog" data-k="${k}" aria-pressed="${on[k]}" aria-label="${on[k]?'Remove':'Add'} the ${esc(l.toLowerCase())}">${on[k]?'◉':'○'}</button>`}<button type="button" class="cst-lnm" data-ars="pick" data-k="${k}">${esc(nm[k]||l)}</button><button type="button" class="cst-ic" data-ars="lock" data-k="${k}" aria-pressed="${!!AS.lock[k]}" aria-label="${AS.lock[k]?'Unlock':'Lock'} the ${esc(l.toLowerCase())}">${AS.lock[k]?'🔒':'🔓'}</button></div>`).join('');
  let insp='';
  if(a.c){const p=czChargePos(a),x=typeof a.px==='number'?a.px:p.x,y=typeof a.py==='number'?a.py:p.y;
    insp=`<div class="cst-grid"><label for="as-i-px">Across</label><input type="number" id="as-i-px" data-ars-in="px" value="${x}" min="0" max="100"><label for="as-i-py">Down</label><input type="number" id="as-i-py" data-ars-in="py" value="${y}" min="0" max="120"><label for="as-i-ps">Size %</label><input type="number" id="as-i-ps" data-ars-in="ps" value="${Math.round((a.ps||1)*100)}" min="50" max="180" step="5"></div>
    ${asArrSegs(a)}
    <button type="button" class="cst-b cst-out" data-ars="ch0">Back to their place</button><p class="hint">Drag the charges on the shield; they snap to the centre line and the middle. Arrow keys nudge them.</p>`;}
  else insp='<p class="hint">Choose a charge in the Charges tab to place it here.</p>';
  return `<div class="cst-ph">Parts</div><div class="cst-lays">${rows}</div><div class="cst-ph">Inspector · Charges</div><div class="cst-insp">${insp}</div>`;
}
function asSeg(lab,f,opts,cur){return `<div class="cst-row"><span class="cst-lab">${lab}</span><div class="cst-seg">${opts.map(([v,l,locked,how])=>`<button type="button" class="cst-b${String(cur)===String(v)?' on':''}${locked?' lk':''}" data-ars="${locked?'locked':'set'}" data-f="${f}" data-v="${esc(String(v))}" aria-pressed="${String(cur)===String(v)}"${locked?` title="${esc(how||'')}"`:''}>${locked?CZ_LOCK:''}${esc(l)}</button>`).join('')}</div></div>`;}
function asSel(f,lab,cur,none,keys,name){
  const ch=!keys;keys=keys||semCharges().sort((x,y)=>(asHas(y)-asHas(x))||UNLOCKS[x].n.localeCompare(UNLOCKS[y].n));name=name||(k=>UNLOCKS[k].n);
  const opt=k=>{const id=f==='su'||f==='su2'?(czHas(CZ_SUP,k)?(k==='stag'?'c-stag':''):'c-'+k):k,lk=!!id&&!asHas(id);return `<option value="${esc(k)}"${cur===k?' selected':''}${lk&&cur!==k?' disabled':''}>${esc(name(k))}${lk?' (locked)':''}</option>`;};
  return `<label class="cst-row"><span class="cst-lab">${esc(lab)}</span><select class="input as-sel" id="as-sel-${f}" data-ars-sel="${f}">${none!=null?`<option value="">${esc(none)}</option>`:''}${ch?asOptGroups(keys,opt):keys.map(opt).join('')}</select></label>`;
}
/* the beasts that may stand as supporters: those among the charges, held ones first */
const asBeasts=()=>CZ_SUP_B.filter(k=>czHas(UNLOCKS,'c-'+k)).sort((x,y)=>(asHas('c-'+y)-asHas('c-'+x))||UNLOCKS['c-'+x].n.localeCompare(UNLOCKS['c-'+y].n));
function asOverlay(a,vb){
  if(!a.c)return '';const sp=czChargeSpots(a);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y,s] of sp){x0=Math.min(x0,x-46*s);y0=Math.min(y0,y-46*s);x1=Math.max(x1,x+46*s);y1=Math.max(y1,y+46*s);}
  const sn=AS.snap||{};
  return `<svg class="cst-ov" viewBox="${vb}" aria-hidden="true">${AS.check?'<path d="M50 -4V124M-4 58H104" class="cst-mid"/>':''}<rect x="${cuR2(x0)}" y="${cuR2(y0)}" width="${cuR2(x1-x0)}" height="${cuR2(y1-y0)}" class="cst-hit${AS.lock.ch?' lk':''}" data-apart="ch"><title>Charges</title></rect>${AS.sel==='ch'?`<rect x="${cuR2(x0)}" y="${cuR2(y0)}" width="${cuR2(x1-x0)}" height="${cuR2(y1-y0)}" class="cst-selb"/><rect x="${cuR2(x1-3)}" y="${cuR2(y1-3)}" width="6" height="6" class="cst-hd" data-ah="1"/>`:''}${sn.x!=null?`<path d="M${sn.x} -60V200" class="cst-snap"/>`:''}${sn.y!=null?`<path d="M-80 ${sn.y}H200" class="cst-snap"/>`:''}</svg>`;
}
function asStage(n,a){
  const U=asUses(n,a),chk=AS.check?asCheck(a):[],big=czArmsSVG(a,{label:'Coat of arms of '+n.name,cls:'as-big',full:AS.full,shield:!AS.full,motto:a.m?(a.mt||n.motto||''):'',scr:scrFor(n,'arms')}),vb=(big.match(/viewBox="([^"]+)"/)||[0,'-3 -3 106 126'])[1];
  const main=AS.see==='page'?`<div class="cst-pap as-pap">${big}${asOverlay(a,vb)}</div>`:`<div class="as-see">${U[AS.see]}</div>`;
  return `<div class="cst-cv" id="as-cv" tabindex="0" aria-label="The arms: arrow keys move the charges">${main}${chk.length?`<ul class="cst-proof" aria-label="Heraldry check">${chk.map(p=>`<li class="${p.ok?'ok':'w'}">${p.ok?'✓':'!'} ${esc(p.t)}${p.fix?` <button type="button" class="as-fix" data-ars="set" data-f="${esc(p.fix.f)}" data-v="${esc(p.fix.v)}" title="${esc(p.fix.lab)}">Use ${esc(p.fix.lab.toLowerCase())}</button>`:''}</li>`).join('')}</ul>`:''}</div>
  <p class="as-blazon"><span class="hint">Blazon</span> ${esc(czBlazon(a))}</p>
  <div class="cst-hist" aria-label="History"><span class="hint">History</span>${AS.hist.length?AS.hist.map((h,i)=>`<button type="button" class="cst-b" data-ars="jump" data-i="${i}">${esc(h.l)}</button>`).join(''):'<span class="hint">Your changes will be listed here; click one to go back to before it.</span>'}</div>`;
}
function asFilm(n,a){const U=asUses(n,a);return `<span class="cst-film-l">In use</span>${Object.entries(AS_SEE).map(([k,l])=>`<button type="button" class="cst-card as-use${AS.see===k?' on':''}" data-ars="see" data-v="${k}" aria-pressed="${AS.see===k}">${U[k]}<span>${esc(l)}</span></button>`).join('')}`;}
const AS_TABS={shield:'Shield',tinct:'Tinctures',charges:'Charges',ach:'Achievement'};
/* named: each tile's name under it (the shields); asTileAttr adds what the charges are found by (asFind) */
function asTiles(f,keys,cur,draw,locked,how,label,named){return `<div class="as-tiles${named?' named':''}" data-tl="${f}">${keys.map((k,i)=>{const lk=locked(k);return asTileHead(f,k,i,keys)+`<button type="button" class="as-tile${String(cur)===String(k)?' on':''}${lk?' lk':''}" id="as-${f}-${k||'none'}" data-ars="${lk?'locked':'set'}" data-f="${f}" data-v="${esc(k)}"${asTileAttr(f,k)} aria-pressed="${String(cur)===String(k)}" title="${esc(label(k)+(lk?': '+how(k):''))}" aria-label="${esc(label(k)+(lk?', locked. '+how(k):''))}">${draw(k)}${lk?CZ_LOCK:''}${named?`<span class="as-tl">${esc(label(k))}</span>`:''}</button>`;}).join('')}</div>`;}
function asTinc(f,cur,lab){return `<div class="cst-row"><span class="cst-lab">${lab} <b>${esc(CZ_TINCT[cur]?CZ_TINCT[cur][0]:'')}</b></span><div class="as-tincs">${Object.keys(CZ_TINCT).map(t=>{const lk=!czTnOk(t),nm=CZ_TINCT[t][0];return `<button type="button" class="as-tn${cur===t?' on':''}${lk?' lk':''}" data-ars="${lk?'locked':'set'}" data-f="${f}" data-v="${t}" aria-pressed="${cur===t}" title="${esc(nm+(lk?': '+unlockHow(CZ_TN_U[t]):CZ_METAL[t]?' (a metal)':CZ_FUR[t]?' (a fur)':' (a colour)'))}" aria-label="${esc(nm)}">${czTnSw(t)}</button>`;}).join('')}</div></div>`;}
function asRight(n,a){
  const tab=AS.tab,charges=tab==='charges'?semCharges():[];let b='';
  const mini=x=>czArmsSVG(x,{shield:1});
  if(tab==='shield')b=`<div class="cst-row"><span class="cst-lab">Shape${asMineBtn()}</span>${asTiles('s',Object.keys(CZ_SHIELDS),a.s,k=>mini({...a,s:k,c:'',c2:'',or:''}),k=>!czShOk(n,k),k=>czShHow(k),k=>CZ_SHIELDS[k],1)}</div>
    <div class="cst-row"><span class="cst-lab">Division</span>${asTiles('d',Object.keys(CZ_DIVS),a.d,k=>mini({...a,d:k,c:'',c2:'',or:'',sm:'',cq:''}),()=>false,()=>'',k=>CZ_DIVS[k])}</div>
    ${czLnOk(a.d)?`<div class="cst-row"><span class="cst-lab">Line of the division</span>${asTiles('ln',[''].concat(Object.keys(CZ_LN)),a.ln||'',k=>mini({...a,ln:k,c:'',c2:'',or:'',sm:'',cq:''}),()=>false,()=>'',k=>k?CZ_LN[k]:'Straight')}</div>`:''}
    <div class="cst-row"><span class="cst-lab">An ordinary on top</span>${asTiles('or',[''].concat(Object.keys(CZ_ORD)),a.or||'',k=>k?mini({...a,c:'',c2:'',sm:'',cq:'',or:k,ot:a.ot||'or'}):'<span class="as-none">None</span>',()=>false,()=>'',k=>k?cap1(CZ_ORD[k].replace(/^an? /,'')):'No ordinary')}</div>
    ${a.or&&czLnOk(a.or)?`<div class="cst-row"><span class="cst-lab">Line of the ordinary</span>${asTiles('lo',[''].concat(Object.keys(CZ_LN)),a.lo||'',k=>mini({...a,lo:k,c:'',c2:'',sm:'',cq:''}),()=>false,()=>'',k=>k?CZ_LN[k]:'Straight')}</div>`:''}
    <div class="cst-row"><span class="cst-lab">A canton or an inescutcheon</span>${asTiles('cq',['','canton','inesc'],a.cq||'',k=>k?mini({...a,c:'',c2:'',sm:'',cq:k,cqt:a.cqt||'ermine'}):'<span class="as-none">None</span>',()=>false,()=>'',k=>k?CZ_CQ[k][0]:'No canton or inescutcheon')}</div>`;
  else if(tab==='tinct'){const many=a.c&&(a.cn||1)>1&&(a.cn||1)<=3,cx=i=>Array.isArray(a.cx)&&a.cx[i]||a.ct;b=`${asTinc('t0',a.t[0],'Field')}${a.d!=='plain'?asTinc('t1',a.t[1],'Second tincture'):''}${a.sm?asTinc('smt',a.smt||'or','Semé'):''}${a.or?asTinc('ot',a.ot||'or','Ordinary'):''}${a.c?asTinc('ct',a.ct,many?'First charge':'Charges'):''}${many?asTinc('cx0',cx(0),'Second charge'):''}${a.c&&a.cn===3?asTinc('cx1',cx(1),'Third charge'):''}${a.c2?asTinc('ct2',a.ct2||'or','Charge in chief'):''}${a.cq?asTinc('cqt',a.cqt||'ermine',CZ_CQ[a.cq][0]):''}${a.cq&&a.cqc?asTinc('cqct',a.cqct||'or','Charge on the '+CZ_CQ[a.cq][0].toLowerCase()):''}${a.su?asTinc('sut',a.sut||'or','Dexter supporter')+asTinc('sut2',a.sut2||a.sut||'or','Sinister supporter'):''}${a.cr==='ch'?asTinc('crt',a.crt||a.t[1],'The crest’s charge'):''}
    <p class="hint">Or and argent (gold and silver) are the metals. Heraldry puts metal on colour and colour on metal, so everything stands out. The furs (ermine, vair, potent and their kin) sit on either.</p>`;}
  else if(tab==='charges')b=`<div class="cst-row"><span class="cst-lab">Charge${asMineBtn()}</span>${asFindBar()}${asTiles('c',[''].concat(charges),a.c||'',k=>k?mini({...a,d:'plain',or:'',c2:'',c:k,cn:1,px:undefined,py:undefined,ps:undefined,s:'heater'}):'<span class="as-none">None</span>',k=>!!k&&!asHas(k),k=>unlockHow(k),k=>k?UNLOCKS[k].n:'No charge')}</div>
    ${a.c?asArrSegs(a):''}
    ${a.c?asSeg('Facing','cp',[['','As drawn']].concat(Object.entries(CZ_CP).map(([k,v])=>[k,v[0]])),a.cp||''):''}
    <div class="cst-row"><span class="cst-lab">A second charge, in chief</span>${asTiles('c2',[''].concat(charges),a.c2||'',k=>k?mini({...a,d:'plain',or:'chief',ot:a.ot||'or',c:'',c2:k,ct2:a.ct2||'gules',s:'heater',sm:'',cq:''}):'<span class="as-none">None</span>',k=>!!k&&!asHas(k),k=>unlockHow(k),k=>k?UNLOCKS[k].n:'None')}</div>
    ${asSel('sm','Semé: the field strewn with',a.sm||'','Nothing')}
    ${a.cq?asSel('cqc','On the '+CZ_CQ[a.cq][0].toLowerCase(),a.cqc||'','Nothing'):'<p class="hint">Add a canton or an inescutcheon in the Shield tab to put a charge on it.</p>'}`;
  else{const anm=n.animal?'Your '+n.animal:'Your national animal',snm=k=>k==='animal'?anm:czHas(CZ_SUP,k)?cap1(k):UNLOCKS['c-'+k].n,sups=['lion','eagle','stag','animal'].concat(asBeasts());
    b=`${asSeg('Crest','cr',[['','None']].concat(Object.keys(CZ_CREST).map(k=>[k,cap1(CZ_CREST[k].replace(/^an? /,''))])),a.cr||'')}
    ${a.cr==='ch'?asSel('crc','The crest’s charge',a.crc||'',null):''}
    ${asSeg('Supporters','su',[['','None'],['lion','Lions'],['eagle','Eagles'],['stag','Stags',!asHas('c-stag'),unlockHow('c-stag')],['animal',n.animal?'Your '+n.animal+(/s$/.test(n.animal)?'':'s'):'Your national animal']],a.su||'')}
    ${asSel('su','Or a beast from your charges',czSupOk(a.su)?a.su:'','Choose a beast',asBeasts(),k=>UNLOCKS['c-'+k].n)}
    ${a.su?asSel('su2','The sinister supporter',a.su2||'','The same as the dexter',sups.filter(k=>k!==a.su),snm):''}
    ${asSeg('Mantling','mn',[['','None']].concat(Object.entries(CZ_MN).map(([k,v])=>[+k,v])),a.mn||'')}
    ${asSeg('Compartment','cm',[['','None']].concat(Object.keys(CZ_COMP).map(k=>[k,cap1(CZ_COMP[k].replace(/^an? /,''))])),a.cm||'')}
    ${asSeg('Motto scroll','m',[[0,'None'],[1,'Shown']],a.m?1:0)}
    <div class="cst-row"><label class="cst-lab" for="as-t-mt">Words on the scroll</label><input class="input" id="as-t-mt" data-ars-txt="mt" maxlength="60" value="${esc(a.mt||'')}" placeholder="${esc(n.motto||'Your nation’s motto')}"></div>
    <p class="hint">The full achievement shows where your arms stand alone, as on your nation page. Coins, notes and other small places keep the shield. Any beast among your charges can stand as a supporter.</p>`;}
  return `<div class="cst-tabs" role="tablist">${Object.entries(AS_TABS).map(([k,l])=>`<button type="button" role="tab" class="cst-tab${k===tab?' on':''}" data-ars="tab" data-v="${k}" aria-selected="${k===tab}">${l}</button>`).join('')}</div><div class="cst-tp">${b}</div>`;
}
function asPaint(only){
  const el=document.getElementById('ar-st');if(!el||!AS.on)return;const n=asN();if(!n){asClose();return;}const a=AS.d;
  if(only==='stage'){const s=document.getElementById('as-stage'),f=document.getElementById('as-film'),l=document.getElementById('as-left'),bar=document.getElementById('as-bar');if(s)s.innerHTML=asStage(n,a);if(f)f.innerHTML=asFilm(n,a);if(l&&!l.contains(document.activeElement))l.innerHTML=asLeft(n,a);if(bar)bar.innerHTML=asBar(n,a);return;}
  const foc=document.activeElement&&el.contains(document.activeElement)?document.activeElement.id:'';
  el.innerHTML=`<div id="as-bar">${asBar(n,a)}</div><div class="cst-main"><aside class="cst-pane" id="as-left">${asLeft(n,a)}</aside><section class="cst-pane cst-stage" id="as-stage">${asStage(n,a)}</section><aside class="cst-pane" id="as-right">${asRight(n,a)}</aside></div><div class="cst-film" id="as-film">${asFilm(n,a)}</div>`;
  if(foc){const x=document.getElementById(foc);if(x)x.focus({preventScroll:true});}
}
/* ── the actions ── */
const AS_LAB={s:'Shield',d:'Division',or:'Ordinary',t0:'Field',t1:'Second tincture',ot:'Ordinary tincture',ct:'Charge tincture',ct2:'Chief charge tincture',sut:'Supporters tincture',c:'Charge',c2:'Charge in chief',cn:'How many',ca:'Arranged',cr:'Crest',su:'Supporters',mn:'Mantling',cm:'Compartment',m:'Motto scroll',
  ln:'Line of the division',lo:'Line of the ordinary',cp:'Facing',cx0:'Second charge tincture',cx1:'Third charge tincture',sm:'Semé',smt:'Semé tincture',cq:'Canton or inescutcheon',cqt:'Canton tincture',cqc:'Charge on the canton',cqct:'Its charge’s tincture',su2:'Sinister supporter',sut2:'Sinister supporter tincture',crc:'Crest’s charge',crt:'Crest’s charge tincture'};
function asSet(f,v,label){
  asDo(label,a=>{
    if(f==='t0'||f==='t1')a.t[+f[1]]=v;
    else if(f==='cx0'||f==='cx1'){const cx=Array.isArray(a.cx)?a.cx.slice(0,2):[];while(cx.length<2)cx.push('');cx[+f[2]]=v===a.ct?'':v;if(cx.some(Boolean))a.cx=cx;else delete a.cx;}
    else if(f==='or'){if(v){a.or=v;a.ot=a.ot||(CZ_METAL[a.t[0]]?'gules':'or');}else{delete a.or;delete a.ot;delete a.lo;}}
    else if(f==='c'){a.c=v;if(!v){for(const k of ['cn','ca','px','py','ps','cp','cx'])delete a[k];}}
    else if(f==='c2'){if(v){a.c2=v;a.ct2=a.ct2||'or';}else{delete a.c2;delete a.ct2;}}
    else if(f==='cn'){const k=+v;if(k>1)a.cn=k;else{delete a.cn;delete a.ca;delete a.cx;}}
    else if(['ca','cr','cm','ln','lo','cp'].includes(f)){if(v)a[f]=v;else delete a[f];if(f==='cr'){if(v==='ch'){a.crc=a.crc||a.c||'c-lion';a.crt=a.crt||a.t[1];}else{delete a.crc;delete a.crt;}}}
    else if(f==='sm'){if(v){a.sm=v;a.smt=a.smt||(CZ_METAL[a.t[0]]?'gules':'or');}else{delete a.sm;delete a.smt;}}
    else if(f==='cq'){if(v){a.cq=v;a.cqt=a.cqt||'ermine';}else{for(const k of ['cq','cqt','cqc','cqct'])delete a[k];}}
    else if(f==='cqc'){if(v){a.cqc=v;a.cqct=a.cqct||'or';}else{delete a.cqc;delete a.cqct;}}
    else if(f==='crc'){if(v)a.crc=v;}
    else if(f==='su'){if(v){a.su=v;a.sut=a.sut||'or';if(a.su2===v)delete a.su2;}else{for(const k of ['su','sut','su2','sut2','san'])delete a[k];}}
    else if(f==='su2'){if(v&&v!==a.su)a.su2=v;else delete a.su2;}
    else if(f==='sut2'){if(v&&v!==(a.sut||'or'))a.sut2=v;else delete a.sut2;}
    else if(f==='mn'){if(v)a.mn=+v;else delete a.mn;}
    else if(f==='m')a.m=+v?1:0;
    else a[f]=v;
    /* an arrangement the new count or chief does not allow goes (17 December 2026) */
    if(typeof czArrFix==='function')czArrFix(a);
  });
  asPaint();
}
function asSurprise(){
  const n=asN(),r=rng(hash(String(n.seed||n.name)+':as:'+Date.now())),pk=x=>x[Math.floor(r()*x.length)],met=['or','argent'],col=['gules','azure','vert','purpure','sable'];
  const shields=Object.keys(CZ_SHIELDS).filter(k=>czShOk(n,k)),charges=semCharges().filter(asHas);
  asDo('Surprise me',a=>{if(!AS.lock.fd){a.s=pk(shields);a.d=pk(Object.keys(CZ_DIVS).slice(0,9));const m=pk(met),c=pk(col);a.t=r()<.5?[c,m]:[m,c];if(r()<.3)a.ln=pk(Object.keys(CZ_LN));else delete a.ln;}
    if(!AS.lock.or){if(r()<.4){a.or=pk(Object.keys(CZ_ORD));a.ot=CZ_METAL[a.t[0]]?pk(col):pk(met);}else{delete a.or;delete a.ot;}}
    if(!AS.lock.ch){a.c=pk(charges);a.ct=CZ_METAL[a.t[0]]?pk(col):pk(met);a.cn=pk([1,1,2,3]);if(a.cn===1)delete a.cn;delete a.ca;delete a.px;delete a.py;delete a.ps;}
    if(!AS.lock.cr)a.cr=pk(['',...Object.keys(CZ_CREST)])||undefined;if(!AS.lock.su)a.su=pk(['','lion','eagle','animal'])||undefined;if(a.su)a.sut=a.sut||'or';if(!AS.lock.cm)a.cm=pk(['',...Object.keys(CZ_COMP)])||undefined;if(!AS.lock.mn)a.mn=r()<.5?pk([1,2,3,4]):undefined;
    for(const k of Object.keys(a))if(a[k]===undefined)delete a[k];});
  asPaint();
}
function asExport(kind){
  const n=asN(),svg=czArmsSVG(AS.d,{full:AS.full,motto:AS.d.m?(AS.d.mt||n.motto||''):''}).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace(/class="cz-ol"/g,'stroke="#151515"').replace(/class="cz-sc"/g,'fill="#F4ECD8" stroke="#151515"').replace(/class="cz-sc-e"/g,'fill="#E3D6B8" stroke="#151515"').replace(/class="cz-sc-t"/g,'font-family="Cinzel,Georgia,serif" fill="#151515"'),base=String(n.name||'arms').toLowerCase().replace(/[^a-z0-9]+/g,'-');
  if(kind==='svg'){cstDown(new Blob([svg],{type:'image/svg+xml'}),base+'-arms.svg');toast('Your arms are saved as an SVG.');return;}
  const vb=(svg.match(/viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)"/)||[0,0,0,106,126]).slice(3).map(Number),k=1200/Math.max(vb[0],vb[1]),img=new Image(),u=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  img.onload=()=>{const cv=document.createElement('canvas');cv.width=Math.round(vb[0]*k);cv.height=Math.round(vb[1]*k);cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);URL.revokeObjectURL(u);cv.toBlob(b=>{if(b){cstDown(b,base+'-arms.png');toast('Your arms are saved as a picture.');}},'image/png');};
  img.onerror=()=>{URL.revokeObjectURL(u);toast('The picture could not be made in this browser. Export SVG instead.');};img.src=u;
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-ars]');if(!el||!S.nation)return;const a=el.dataset.ars,v=el.dataset.v,k=el.dataset.k;
  if(a==='open'){e.preventDefault();asOpen();return;}if(!AS.on)return;
  switch(a){
    case 'close':asClose();break;case 'undo':asUndo();break;case 'redo':asRedo();break;case 'jump':while(AS.hist.length>+el.dataset.i)asUndo();break;
    case 'check':case 'full':AS[a]=!AS[a];asPaint();break;
    case 'see':AS.see=v;asPaint('stage');break;case 'tab':AS.tab=v;asPaint();break;
    case 'save':asSave();break;case 'discard':AS.d=clone(cz(S.nation).a||czDefaultArms(S.nation,1));AS.hist=[];AS.fut=[];asPaint();toast('Back to your saved arms.');break;
    case 'svg':asExport('svg');break;case 'png':asExport('png');break;case 'surprise':asSurprise();break;
    case 'pick':AS.sel=k;if(k==='ch'||k==='c2'||k==='sm')AS.tab='charges';else if(k==='or'||k==='fd'||k==='cq')AS.tab='shield';else AS.tab='ach';asPaint();break;
    case 'lock':AS.lock[k]=!AS.lock[k];asPaint();break;
    case 'tog':{const d=AS.d,on={m:!!d.m,su:!!d.su,cr:!!d.cr,mn:!!d.mn,cm:!!d.cm,cq:!!d.cq,c2:!!d.c2,ch:!!d.c,sm:!!d.sm,or:!!d.or}[k];
      const add={m:['m',1],su:['su','lion'],cr:['cr','helm'],mn:['mn',1],cm:['cm','grass'],cq:['cq','canton'],c2:['c2','c-star'],ch:['c','c-lion'],sm:['sm','c-star'],or:['or','chief']}[k];if(!add)break;
      asSet(add[0],on?(add[0]==='m'?0:''):add[1],`${on?'Removed':'Added'} the ${AS_PARTS.find(p=>p[0]===k)[1].toLowerCase()}`);break;}
    case 'set':asSet(el.dataset.f,el.dataset.f==='cn'||el.dataset.f==='m'||el.dataset.f==='mn'?(v===''?'':+v):v,`${AS_LAB[el.dataset.f]||el.dataset.f}: ${(el.getAttribute('title')||el.textContent).trim().split(':')[0]}`);break;
    case 'locked':toast('Locked. '+((el.getAttribute('title')||'').split(': ').slice(1).join(': ')||''));break;
    case 'ch0':asDo('Charges back in place',d=>{delete d.px;delete d.py;delete d.ps;});asPaint();break;
  }
});
document.addEventListener('input',e=>{
  if(!AS.on)return;const t=e.target,k=t.dataset&&t.dataset.arsIn;
  if(t.dataset&&t.dataset.arsTxt==='mt'){asDo('Words on the scroll',a=>{const v=czText(t.value,60);if(v){a.mt=v;a.m=1;}else delete a.mt;});asPaint('stage');return;}
  if(!k)return;const v=+t.value;if(!Number.isFinite(v))return;
  asDo('Charges '+{px:'across',py:'down',ps:'size'}[k],a=>{const p=czChargePos(a);if(k==='ps'){const s=Math.min(1.8,Math.max(.5,v/100));if(s===1)delete a.ps;else a.ps=s;}else{if(typeof a.px!=='number'){a.px=p.x;a.py=p.y;}a[k]=Math.min(k==='px'?100:120,Math.max(0,v));}});
  asPaint('stage');
});
document.addEventListener('change',e=>{if(!AS.on)return;const t=e.target,f=t.dataset&&t.dataset.arsSel;if(!f)return;
  if(f==='see'){AS.see=cuHas(AS_SEE,t.value)?t.value:'page';asPaint('stage');return;}
  if(['sm','cqc','crc','su','su2'].includes(f)){const o=t.selectedOptions&&t.selectedOptions[0];if(f==='su'&&!t.value)return;asSet(f,t.value,`${AS_LAB[f]}: ${t.value&&o?o.textContent.replace(/ \(locked\)$/,''):'none'}`);}});
/* dragging the charges, nudging them with the keys */
document.addEventListener('pointerdown',e=>{
  if(!AS.on||e.button>0)return;const ov=e.target.closest&&e.target.closest('#ar-st .cst-ov');if(!ov)return;const hit=e.target.closest('[data-apart]'),hd=e.target.closest('[data-ah]');if(!hit&&!hd)return;
  if(AS.lock.ch){toast('The charges are locked. Unlock them in Parts to move them.');return;}
  e.preventDefault();AS.sel='ch';const r=ov.getBoundingClientRect(),vb=ov.viewBox.baseVal,u=Math.max(vb.width/r.width,vb.height/r.height),a=AS.d,p=czChargePos(a);
  AS.drag={x0:e.clientX,y0:e.clientY,u,size:!!hd,ox:typeof a.px==='number'?a.px:p.x,oy:typeof a.py==='number'?a.py:p.y,os:a.ps||1,started:false};
});
document.addEventListener('pointermove',e=>{
  const D=AS.drag;if(!D)return;const dx=(e.clientX-D.x0)*D.u,dy=(e.clientY-D.y0)*D.u;if(!D.started&&Math.abs(dx)+Math.abs(dy)<1)return;
  if(!D.started){D.started=true;AS.hist.push({l:D.size?'Resized the charges':'Moved the charges',d:JSON.stringify(AS.d),t:Date.now()});AS.fut=[];}
  const a=AS.d;AS.snap={};
  if(D.size){a.ps=Math.round(Math.min(1.8,Math.max(.5,D.os*(1+(dx+dy)/90)))*100)/100;}
  else{let x=D.ox+dx,y=D.oy+dy;if(!e.altKey){if(Math.abs(x-50)<3){x=50;AS.snap.x=50;}if(Math.abs(y-58)<3){y=58;AS.snap.y=58;}}a.px=Math.round(Math.min(100,Math.max(0,x))*10)/10;a.py=Math.round(Math.min(120,Math.max(0,y))*10)/10;}
  const pap=document.querySelector('#ar-st .as-pap');if(pap){const n=asN(),big=czArmsSVG(a,{label:'Coat of arms of '+n.name,cls:'as-big',full:AS.full,shield:!AS.full,motto:a.m?(a.mt||n.motto||''):'',scr:scrFor(n,'arms')});pap.innerHTML=big+asOverlay(a,(big.match(/viewBox="([^"]+)"/)||[0,'-3 -3 106 126'])[1]);}
});
document.addEventListener('pointerup',()=>{const D=AS.drag;if(!D)return;AS.drag=null;AS.snap=null;if(D.started)asPaint();});
document.addEventListener('keydown',e=>{
  if(!AS.on)return;const tg=e.target,typing=tg&&/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName);
  if(e.key==='Escape'){e.preventDefault();asClose();return;}
  if((e.ctrlKey||e.metaKey)&&!typing){const k=e.key.toLowerCase();if(k==='z'&&!e.shiftKey){e.preventDefault();asUndo();return;}if(k==='y'||k==='z'&&e.shiftKey){e.preventDefault();asRedo();return;}}
  const ar={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!ar||typing||!AS.d.c||AS.lock.ch||!tg||!tg.closest||!tg.closest('#as-stage'))return;
  e.preventDefault();const m=e.shiftKey?5:1;asDo('Nudged the charges',a=>{const p=czChargePos(a);if(typeof a.px!=='number'){a.px=p.x;a.py=p.y;}a.px=Math.min(100,Math.max(0,a.px+ar[0]*m));a.py=Math.min(120,Math.max(0,a.py+ar[1]*m));});asPaint('stage');document.getElementById('as-cv')?.focus({preventScroll:true});
});


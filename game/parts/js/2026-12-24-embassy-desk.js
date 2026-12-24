/* ───────── Fifteen missions kept in hand (24 December 2026; docs/embassies.md › Keeping many missions) ─────────
   The bar over Embassy Row (view, filter, order), the panel that sends materials to every mission in the player's order,
   and what a host's foreign missions bring it. The rules are js/0870-embassies.js; styles css/2026-12-24-embassy-desk.css. */
function emBar(D){
  const all=D.kind.size,cnt=k=>[...D.kind.values()].filter(v=>v===k).length;
  const chip=(k,l,c)=>`<button type="button" class="chip-btn${D.f===k?' on':''}" data-act="em-filter" data-v="${k}" aria-pressed="${D.f===k}">${l} <b class="num">${c}</b></button>`;
  const view=(v,l)=>{const on=(v==='small')===D.small;return `<button type="button" class="seg-b${on?' on':''}" data-act="em-view" data-v="${v}" aria-pressed="${on}">${l}</button>`;};
  return `<div class="em-bar"><div class="seg" role="group" aria-label="How the missions are shown">${view('full','Full cards')}${view('small','Compact')}</div>
    <div class="em-flt" role="group" aria-label="Which missions are shown">${chip('','All',all)}${EM_KINDS.filter(([k])=>cnt(k)).map(([k,l])=>chip(k,l,cnt(k))).join('')}</div>
    <label class="em-sort"><span>Sort by</span><select class="input" id="em-sort">${EM_SORT.map(([k,l])=>`<option value="${k}"${D.s===k?' selected':''}>${l}</option>`).join('')}</select></label></div>`;
}
/* materials as a row of icons and amounts */
function emMats(g){return RES.filter(r=>g[r]).map(r=>`<span class="em-m">${resIco(r)}<b class="num">${fmtAmt(g[r])}</b> ${esc(resName(r))}</span>`).join('');}
const EM_ARR={top:'M4 3h8M8 13V6M4.5 9.2 8 5.8l3.5 3.4',up:'M4 10l4-4 4 4',down:'M4 6l4 4 4-4'};
/* one press for every mission: what it sends, and the order it sends in, with who is left out */
/*@lazy-view*/
function emAllHTML(n,now){
  const P=emPlan(n,stockNow(n,now)),can=P.filter(p=>p.k!=='work');if(!can.length)return '';
  const on=P.filter(p=>p.on),got=on.filter(p=>Object.keys(p.g).length),full=got.filter(p=>p.full),part=got.length-full.length,sum={},lack={};
  for(const p of on){for(const r in p.g)sum[r]=Math.round(((sum[r]||0)+p.g[r])*10)/10;for(const r in p.short)lack[r]=Math.round(((lack[r]||0)+p.short[r])*10)/10;}
  const st=k=>`${k} ${k===1?'stage':'stages'}`,say=!on.length?'No mission is set to be sent to. Choose which ones below.'
    :!got.length?`${on.length===1?'One mission waits':`${on.length} missions wait`} for materials, and your stock has none of what ${on.length===1?'it needs':'they need'}.`
    :`${on.length===1?'One mission waits':`${on.length} missions wait`} for materials. Your stock ${full.length?`completes ${st(full.length)}${part?` and gives part of ${part} more`:''}`:`gives part of ${st(part)}`}.`;
  const rows=P.map((p,i)=>{const x=findNation(p.id),nm=x?x.n.name:'',mv=(v,l,off)=>`<button type="button" class="btn ghost sm em-mv" data-act="em-q-mv" data-id="${esc(p.id)}" data-v="${v}" aria-label="${esc(`${l}: ${nm}`)}" title="${l}"${off?' disabled':''}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${EM_ARR[v]}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    const gets=p.k==='work'?`<span class="hint">Builders at work${p.B.u>now?`, ${esc(fmtDur(p.B.u-now))} left`:''}</span>`
      :!p.on?`<span class="hint">Left out. Needs ${esc(list(RES.filter(r=>p.need[r]).map(r=>`${fmtAmt(p.need[r])} ${resName(r)}`)))}</span>`
      :Object.keys(p.g).length?`${emMats(p.g)}<span class="em-ok${p.full?'':' part'}">${p.full?'Completes the stage':`Short of ${esc(list(RES.filter(r=>p.short[r]).map(r=>`${fmtAmt(p.short[r])} ${resName(r)}`)))}`}</span>`
      :`<span class="hint">Nothing left for it. Needs ${esc(list(RES.filter(r=>p.need[r]).map(r=>`${fmtAmt(p.need[r])} ${resName(r)}`)))}</span>`;
    return `<li class="em-ql${p.k==='work'||!p.on?' off':''}"><span class="em-qn num">${i+1}</span><span class="em-qw">${x?alFlag(x):''}<span><b data-no-tr="">${esc(nm)}</b><span class="hint">${esc(EM_LV[p.B.L].n)}, stage ${p.B.j+1} of ${p.B.N}${p.k==='idle'?' (not begun)':''}</span></span></span><span class="em-qg">${gets}</span>
      <span class="em-qb">${p.k==='work'?'':`<button type="button" class="chip-btn${p.on?' on':''}" data-act="em-q-on" data-id="${esc(p.id)}" aria-pressed="${p.on}" aria-label="${esc(`Send to ${nm}`)}">${p.on?'Sending':'Left out'}</button>`}${mv('top','To the top',!i)}${mv('up','Up',!i)}${mv('down','Down',i===P.length-1)}</span></li>`;}).join('');
  const by=(v,l)=>`<button type="button" class="chip-btn" data-act="em-q-by" data-v="${v}">${l}</button>`;
  return `<section class="section em-all" id="em-all"><div class="em-all-h"><div><h2 class="h2">Send to all missions</h2><p class="muted">${say}</p></div><button type="button" class="btn" data-act="em-send"${got.length?'':' disabled'}>${got.length>1?`Send to ${got.length} missions`:'Send materials'}</button></div>
    ${got.length?`<p class="em-ms"><span class="lbl">Sends</span>${emMats(sum)}</p>`:''}${Object.keys(lack).length?`<p class="em-ms short"><span class="lbl">Still short after</span>${emMats(lack)}</p>`:''}
    <details class="em-more em-order"><summary>The order, and who is sent to</summary><p class="hint">The first gets all it can use before the next gets anything. A mission whose next level is not begun is left out until you say otherwise.</p>
    <div class="em-by"><span class="lbl">Put first</span>${by('near','Nearest to done')}${by('high','Highest level')}${by('old','Opened first')}</div><ol class="em-q">${rows}</ol></details></section>`;
}
/* what a host's foreign missions bring it, into the stockpile and into the goods' own list of what comes and goes */
function emHostGoods(n){if(!n||n.npc)return 0;let E;try{E=economy();}catch(e){return 0;}const i=E.byDoc.get(n);return i===undefined?0:emHostOf(E.T.list[i].id).g;}
STOCK_ADDS.push(n=>{const g=emHostGoods(n);return g>0?{goods:g}:null;});
rbdParts=(f=>function(n,r){const P=f.apply(this,arguments);try{if(P&&r==='goods'&&Array.isArray(P.stock)){const g=emHostGoods(n);if(g>0)P.stock.push(['Foreign missions in your capital',g]);}}catch(e){}return P;})(rbdParts);

/* ───────── income tax, round two (29 November 2026) ─────────
   A player asked how income tax could stand at 80% with the nation still standing, and said the decree was too small and
   too slow to keep up. Edicts raise tax about seven times as often as they cut it, and tax on its own touches only growth
   (above 50%) and migration (above 45%). The owner picked: 1 a card of what tax does, 2 a gauge, 3 a ledger of where it
   came from, 4 a tax mark on edict motions, 7 links and a Help section, 8 notices at the lines, 9 bigger cuts at high
   rates, 10 cuts more often than rises, 11 a tax ceiling, 12 "fund it without new taxes", 13 a spending cut, 16 the
   Finance Minister, 17 the Treasury, 18 a tax revolt crisis above 70%, 19 faster easing above 50%, 23 a faster mandate
   between 20% and 45%.
   - The decree (gvTaxPlan): a cut takes 3 points below 40%, 5 from 40% to 60% and 8 above (txCutSize), one more with a
     Finance Minister of skill 4 or more (txFin); one cut every 3 days, as often as the mandate allows while tax is above
     50%; a rise 3 points, once a week. The clocks: n.txk {c cut, r rise, s spending cut} (n.txd stays as before).
   - A spending cut (txSpendPlan): up to 5 points of the budget from one department (as the emergency budget moves), and income tax falls by the same
     part, so every other department keeps its money. Its own score moves by one, as the emergency budget's does.
   - The ceiling (n.txc {v,t}): from 20% to 75%, 3 mandate, changed once a week, lifted any time. Edicts, crises and
     briefings cannot take tax past it, and easing back toward 35% from below stops there (txDriftAt). It does not cut.
   - Tax rises on a player's record go through txRiseOf (applyEffects): the Treasury keeps 30% of each out (40% at gold,
     50% as the Exchequer, 60% at gold II), then the ceiling the rest past it. What they kept out goes in the ledger.
   - "Fund it without new taxes" on a motion that raises tax: 1 mandate, the rise stays out, and public debt rises (n.txb).
   - The ledger (n.txl): [t, kind, points, id, rate after, {c,t,f} kept out], the last 30 days and 80 lines. Easing back
     and anything unlisted is what is left between the lines (txLedger).
   - Notices (n.txn, the band the last one was for): crossing 45%, 50% or 70% either way, with half a point of slack down.
   All private (NX keys txl, txc, txk, txb, txn). ── */
const TX_GROW=50,TX_MIG=45,TX_FUND=20,TX_REVOLT=70,TX_SWEET=[20,45],TX_SWEET_MD=1.25,TX_LINES=[45,50,70];
const TX_CUT_GAP=3*DAY,TX_CAP_GAP=7*DAY,TX_CAP_MIN=20,TX_CAP_MAX=75,TX_S_PTS=5,TX_FREE_DEBT=4,TX_LEDGER_DAYS=30,TX_LEDGER_MAX=80,TX_REVOLT_DAYS=10;
const TX_TRS='treasury',TX_TRS_F=[0.3,0.5],TX_TRS_UG=0.02;
/* what applyEffects kept out of the last rises: txStart clears it and gives the rate before, txTake reads it into the
   ledger after (with f, a rise funded without new taxes) and gives what was kept out */
var TXS={c:0,t:0};
function txStart(n){TXS.c=0;TXS.t=0;return +(n&&n.s&&n.s.tax)||0;}
function txTake(n,now,k,tx0,id,f){const x={c:TXS.c,t:TXS.t,f:f||0};TXS.c=0;TXS.t=0;txNote(n,now,k,(+n.s.tax||0)-tx0,id,x);return x;}

/* ── the rate and how it eases back ── */
/* the rate after dt days of easing back toward DRIFT_TO.tax: 1.5% of the gap a day, 3% while above 50% */
function txDriftCalc(t,dt){
  const T=DRIFT_TO.tax,H=50,qf=0.97,qs=0.985;if(!(dt>0)||!isFinite(t))return t;
  if(t>H&&H>T){const need=Math.log((H-T)/(t-T))/Math.log(qf);if(dt<=need)return T+(t-T)*Math.pow(qf,dt);t=H;dt-=need;}
  return t+(T-t)*(1-Math.pow(qs,dt));
}
/* … never up past the nation's ceiling: easing back toward 35% from below stops there */
function txDriftAt(n,t,dt){const r=txDriftCalc(t,dt),c=txCapOf(n);return c!=null&&r>t&&r>c?Math.max(t,c):r;}
function txCapOf(n){const c=n&&n.txc;return c&&typeof c.v==='number'&&c.v>=TX_CAP_MIN&&c.v<=TX_CAP_MAX?c.v:null;}
function txCapWait(n,now){const c=n&&n.txc;return c&&typeof c.v==='number'&&typeof c.t==='number'?Math.max(0,c.t+TX_CAP_GAP-now):0;}
function txSweet(n){const t=+(n&&n.s&&n.s.tax);return t>=TX_SWEET[0]&&t<=TX_SWEET[1];}
const txGovSize=t=>t>62?'enormous':t>44?'large':t>24?'moderately sized':t>=6?'lean':'skeletal';

/* ── what keeps a rise out: the Treasury, the ceiling ── */
/* the best finished Treasury in the cities the nation holds: {f part of a rise kept out, l tier, u upgrades, ln line} */
function txTreasury(n,now){
  const o={f:0,l:0,u:0,ln:''};if(!n||n.npc||typeof cityList!=='function')return o;now=now||Date.now();
  let T=null,i;if(S.nation&&(n===S.nation||n.founded===S.nation.founded&&n.seed===S.nation.seed))try{T=territory();i=T.byId[myId()];}catch(e){T=null;}
  try{for(const c of cityList(n))for(const b of c.b||[]){
    if(!b||b.k!==TX_TRS||!(b.d<=now))continue;if(T&&(i===undefined||T.owner[c.c]!==i))continue;
    const t=cxTier(b,now),l=t.t>=2?2:1,u=cxUps(b,now),f=TX_TRS_F[l-1]+TX_TRS_UG*u;
    if(f>o.f){o.f=f;o.l=l;o.u=u;o.ln=l>=2?bTierLineKey(TX_TRS,2,t.ln):'';}}}catch(e){}
  return o;
}
/* a tax rise of v (an edict's own number) as applyEffects makes it: scaled by 0.6 and eased near the top, then the
   Treasury's part and anything past the ceiling kept out. dry: only work it out */
function txRiseRaw(cur,v){return v*0.6*Math.min(1.3,(100-cur)/45);}
function txRiseOf(n,v,dry){
  const cur=+n.s.tax||0,r0=Math.max(0,txRiseRaw(cur,v)),tr=txTreasury(n).f,r1=r0*(1-tr),c=txCapOf(n),r2=c==null?r1:Math.min(r1,Math.max(0,c-cur));
  if(!dry){TXS.t+=r0-r1;TXS.c+=r1-r2;}
  return r2;
}

/* ── the Finance Minister and what decrees cost ── */
function txFin(n){
  const m=n&&!n.npc&&n.s?cabOf(n).fin:null;if(!m)return {m:null,x:0,pts:0,md:0};
  const x=(m.sk-3)*minMult(m);return {m,x,pts:x>=1?1:0,md:m.lo>=60?1:0};
}
/* mandate off a tax decree (a cut, a rise, a spending cut): the Finance Minister's loyalty and the Audit Office */
function txDisc(n){let d=0;try{d+=txFin(n).md;const t=txTreasury(n);if(t.l>=2&&t.ln==='audit')d++;}catch(e){}return d;}
/* how far a cut goes from rate t0 */
function txCutSize(n,t0){return (t0>60?8:t0>=40?5:3)+txFin(n).pts;}
/* the clocks of the last decrees, from n.txk, or the old n.txd */
function txClocks(n){
  const k=n&&n.txk&&typeof n.txk==='object'?n.txk:{},num=v=>typeof v==='number'&&v>0?v:0,o={c:num(k.c),r:num(k.r),s:num(k.s)},d=n&&n.txd;
  if(Array.isArray(d)&&num(d[0])){if(d[1]<0)o.c=Math.max(o.c,d[0]);if(d[1]>0)o.r=Math.max(o.r,d[0]);}
  return o;
}
function txSpendWait(n,now){const k=txClocks(n);if(gvTaxNow(n,now)>TX_GROW)return 0;return k.s?Math.max(0,k.s+TX_CUT_GAP-now):0;}

/* ── the ledger ── */
function txList(n){const L=n&&n.txl;return Array.isArray(L)?L:[];}
function txNote(n,now,k,d,id,x){
  if(!n||n.npc||!n.s)return;
  const stop=!!x&&['c','t','f'].some(q=>x[q]>=0.005);if(!(Math.abs(d)>=0.005)&&!stop)return;
  const e=[now,k,Math.round(d*100)/100,String(id||'').slice(0,40),Math.round((+n.s.tax||0)*100)/100];
  if(stop){const o={};for(const q of ['c','t','f'])if(x[q]>=0.005)o[q]=Math.round(x[q]*100)/100;e.push(o);}
  n.txl=txList(n).filter(r=>r[0]>now-TX_LEDGER_DAYS*DAY).concat([e]).slice(-TX_LEDGER_MAX);
}
/* the last 30 days: where the rate stood at the first line, each kind's points, what was kept out, and what easing back
   and anything unlisted did between the lines (other) */
function txLedger(n,now){
  const L=txList(n).filter(r=>r[0]>now-TX_LEDGER_DAYS*DAY),cur=gvTaxNow(n,now),src={},stop={c:0,t:0,f:0},by=new Map();
  if(!L.length)return {L,cur,src,stop,other:0,from:null,t0:null,top:[]};
  let other=0,prev=null;
  for(const r of L){const before=r[4]-r[2];if(prev!=null)other+=before-prev;prev=r[4];
    const s=src[r[1]]||(src[r[1]]={d:0,n:0});s.d+=r[2];if(Math.abs(r[2])>=0.005)s.n++;
    if(r[5])for(const q of ['c','t','f'])stop[q]+=+r[5][q]||0;
    if((r[1]==='e'||r[1]==='c'||r[1]==='b')&&r[3]){const key=r[1]+':'+r[3],g=by.get(key)||{k:r[1],id:r[3],d:0,n:0};g.d+=r[2];g.n++;by.set(key,g);}}
  other+=cur-prev;
  const top=[...by.values()].filter(g=>Math.abs(g.d)>=0.05).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,6);
  return {L,cur,src,stop,other,from:L[0][4]-L[0][2],t0:L[0][0],top};
}

/* ── fund it without new taxes: public debt instead ── */
function txDebt(n,now){const b=n&&n.txb;if(!Array.isArray(b)||!(b[0]>0))return 0;return b[0]*Math.pow(0.985,Math.max(0,(now||Date.now())-b[1])/DAY);}
function txBorrow(n,r,now){n.txb=[Math.round(Math.min(200,txDebt(n,now)+r*TX_FREE_DEBT)*100)/100,now];}
function txFreeOn(id,o){const f=S.txFree;return !!f&&f.id===id&&Array.isArray(f.o)&&f.o.includes(o);}

/* ── the spending cut ── */
function txSpendPlan(n,k,now){
  if(!n||!BUDGET.some(b=>b[0]===k))return null;
  const base=Object.assign({},n.budget);normBudget(base);
  const tot=BUDGET.reduce((a,[q])=>a+(base[q]||0),0)||1,share=(base[k]||0)/tot*100,t0=gvTaxNow(n,now);
  if(share<GV_SHIFT_MIN)return {none:true,k,share,t0};
  if(t0-GV_TAX_LO<GV_SHIFT_MIN)return {floor:true,k,share,t0};
  let pts=Math.min(TX_S_PTS,share);
  if(t0*(1-pts/100)<GV_TAX_LO)pts=Math.max(0,(1-GV_TAX_LO/t0)*100);
  if(pts<GV_SHIFT_MIN)return {floor:true,k,share,t0};
  const b=Object.assign({},base);b[k]=Math.max(0,Math.round(((b[k]||0)-tot*pts/100)*1000)/1000);normBudget(b);
  const t2=BUDGET.reduce((a,[q])=>a+(b[q]||0),0)||1,t1=Math.round(t0*(1-pts/100)*1000)/1000,e={},st=GV_BUD_STAT[k];
  if(st)e[st[0]]=-st[1];
  const trim=BUDGET.filter(([q])=>q!==k&&(b[q]||0)<(base[q]||0)-1e-6).map(([q])=>q);
  return {k,b,t0,t1,pts:Math.round(pts*10)/10,part:pts<TX_S_PTS-1e-6,shareA:share,shareB:(b[k]||0)/t2*100,e,trim};
}
function gvTxs(k){
  const now=Date.now(),n0=S.nation;if(!n0)return;S.gvTxsFx=null;
  const p=txSpendPlan(n0,k,now);
  if(!p){S.gvTxsMsg='Choose a department.';render();return;}
  if(p.none){S.gvTxsMsg=`${gvBudName(k)} has no spending to cut. Nothing changes and no mandate is spent.`;render();return;}
  if(p.floor){S.gvTxsMsg=`Income tax is at ${GV_TAX_LO}% or less: a decree can cut it no further. Nothing changes and no mandate is spent.`;render();return;}
  const w=txSpendWait(n0,now);if(w>0){S.gvTxsMsg=`One spending cut every 3 days while income tax is ${TX_GROW}% or less: the next in ${fmtWait(w)}.`;render();return;}
  if(!mdOk(n0,'txs',now)){S.gvTxsMsg=mdShort(n0,'txs',now);render();return;}
  const n=clone(n0);driftTick(n,now);gvDecree(n);mdSpend(n,'txs',now);n.budget=p.b;n.s.tax=p.t1;applyEffects(n,p.e);n.txk=Object.assign(txClocks(n0),{s:now});
  txNote(n,now,'s',p.t1-p.t0,k);
  n.log=[{t:now,k:'tax',a:'scut',b:String(Math.round(p.t1*10)/10),fx:p.pts+'|'+k}].concat(n.log||[]).slice(0,60);
  GV_SRC='d';commit(n);
  S.gvTxsMsg=`By decree, ${gvBudName(k)} gives up ${p.pts} points of the budget${p.part?', all it had':''}, and income tax falls from ${pctS(p.t0)} to ${pctS(p.t1)}. The other departments keep what they had.`;S.gvTxsFx=p.e;
  render();toast(`${gvBudName(k)} spending cut: income tax now ${pctS(p.t1)}.`);
}

/* ── the ceiling ── */
function gvTxCap(v){
  const now=Date.now(),n0=S.nation;if(!n0)return;const c0=txCapOf(n0);
  if(!v){if(c0==null)return;const n=clone(n0);n.txc={t:n0.txc.t};n.log=[{t:now,k:'tax',a:'uncap',b:String(c0)}].concat(n.log||[]).slice(0,60);commit(n);
    S.gvTxcMsg=`The ${c0}% ceiling is lifted. Edicts may raise income tax again.`;render();toast('Tax ceiling lifted.');return;}
  v=Math.round(clamp(+v||0,TX_CAP_MIN,TX_CAP_MAX)/5)*5;
  if(c0===v){S.gvTxcMsg=`The ceiling is already ${v}%.`;render();return;}
  const w=txCapWait(n0,now);if(w>0){S.gvTxcMsg=`The ceiling can be changed once a week: the next change in ${fmtWait(w)}. Lifting it is free, at any time.`;render();return;}
  if(!mdOk(n0,'txc',now)){S.gvTxcMsg=mdShort(n0,'txc',now);render();return;}
  const n=clone(n0);gvDecree(n);mdSpend(n,'txc',now);n.txc={v,t:now};
  n.log=[{t:now,k:'tax',a:'cap',b:String(v)}].concat(n.log||[]).slice(0,60);GV_SRC='d';commit(n);
  const t=gvTaxNow(S.nation,now);
  S.gvTxcMsg=`Income tax may not rise above ${v}% now.${t>v?` It stands at ${pctS(t)}: the ceiling does not cut it, but it can only fall from here.`:''}`;
  render();toast(`Tax ceiling set at ${v}%.`);
}

/* ── the page: the gauge, what tax does, the decrees, the ceiling, the ledger ── */
const txGo=(label,cls)=>`<button type="button" class="${cls||'linkish small'}" data-act="go" data-v="government" data-dl="tax">${label}</button>`;
function txGauge(n,now){
  const t=gvTaxNow(n,now),c=txCapOf(n),pos=v=>clamp(v,0,100).toFixed(1)+'%';
  const bands=[[0,6],[6,24],[24,44],[44,62],[62,100]].map(([a,b],i)=>`<i class="tx-gb tx-gb${i}" style="left:${a}%;width:${b-a}%"></i>`).join('');
  const marks=[TX_FUND,DRIFT_TO.tax,TX_MIG,TX_GROW,TX_REVOLT];
  const key=[[`${TX_SWEET[0]}–${TX_SWEET[1]}%`,'your mandate refills 25% faster','sw'],[`${TX_FUND}%`,'public services fully funded from here up',''],[`${DRIFT_TO.tax}%`,'where income tax eases back to',''],
    [`${TX_MIG}%`,'above it, migrants are put off',''],[`${TX_GROW}%`,'above it, population growth slows, and tax eases back twice as fast',''],[`${TX_REVOLT}%`,'above it, a tax revolt can break out','']];
  if(c!=null)key.push([`${c}%`,'your ceiling','cap']);
  return `<div class="tx-g" role="img" aria-label="${esc(`Income tax ${pctS(t)}, on a scale from 0 to 100%`)}">
      <div class="tx-g-bar">${bands}<i class="tx-g-sw" style="left:${TX_SWEET[0]}%;width:${TX_SWEET[1]-TX_SWEET[0]}%"></i>${marks.map(v=>`<b class="tx-g-m" style="left:${v}%"><span>${v}</span></b>`).join('')}${c!=null?`<b class="tx-g-cap" style="left:${c}%"></b>`:''}<span class="tx-g-you" style="left:${pos(t)}"><span>${Math.round(t)}%</span></span></div>
    </div>
    <ul class="tx-g-key">${key.map(([v,l,cl])=>`<li${cl?` class="tx-k-${cl}"`:''}><b>${esc(v)}</b> <span>${esc(l)}</span></li>`).join('')}</ul>`;
}
/* what income tax does at the rate it stands at: [label, state, ok|dn|warn, why] */
function txEffects(n,now){
  const t=gvTaxNow(n,now),N=n.name,out=[],gr=Math.max(0,t-TX_GROW)/150,mg=0.15*Math.max(0,t-TX_MIG),tr=txTreasury(n,now);
  out.push(['Population growth',t>TX_GROW?`${Math.round(gr*100)}% slower`:'not slowed',t>TX_GROW?'dn':'ok',t>TX_GROW?`Above ${TX_GROW}%, each point of income tax slows growth a little: a third slower at 100%.`:`Only income tax above ${TX_GROW}% slows growth.`]);
  out.push(['Migrants',t>TX_MIG?'put off':'not put off',t>TX_MIG?'dn':'ok',t>TX_MIG?`Above ${TX_MIG}%, tax counts against ${N} with people choosing where to live: at ${pctS(t)} it weighs as much as ${Math.max(1,Math.round(mg/0.18))} points of Happiness.`:`Only income tax above ${TX_MIG}% puts migrants off.`]);
  out.push(['Public services',t>=TX_FUND?'fully funded':'underfunded',t>=TX_FUND?'ok':'dn',t>=TX_FUND?`From ${TX_FUND}% up the state can pay for everything it does. More tax gives every department more money, not better scores.`:`Below ${TX_FUND}%, Statistics count fewer doctors, police officers and teachers.`]);
  out.push(['Mandate',txSweet(n)?'refills 25% faster':'normal refill',txSweet(n)?'ok':'',`Between ${TX_SWEET[0]}% and ${TX_SWEET[1]}%, your mandate refills 25% faster.`]);
  out.push(['Tax-relief edicts',t>=45?'all of them can come':t>=30?'some can come':'none come',t>=30?'ok':'',`Edicts offering to cut tax come once it reaches 30%, and more of them from 45%.${t>=TX_GROW?' Above 50%, your Finance Minister also brings one a week.':''}`]);
  out.push(['Tax revolt',t>=TX_REVOLT?'can break out':'no risk',t>=TX_REVOLT?'warn':'ok',`Above ${TX_REVOLT}%, a tax revolt can reach your desk as a crisis.`]);
  out.push(['Treasury',tr.f>0?`tax rises ${Math.round(tr.f*100)}% smaller`:'none built',tr.f>0?'ok':'',tr.f>0?`Your ${tr.l>=2?'Exchequer':'Treasury'} keeps ${Math.round(tr.f*100)}% of every tax rise from edicts, crises and briefings out.`:'A Treasury (it needs a Market Hall) makes tax rises from edicts, crises and briefings 30% smaller.']);
  out.push(['Happiness, approval, income and output','not affected','ok',`The state spends all it takes in: a higher rate gives your departments more to spend, and takes nothing from your people’s income, happiness or approval. That is why a nation can live with 80%.`]);
  return out;
}
function txExplainSec(n,now){
  const t=gvTaxNow(n,now),g=gdp(n,now),cur=esc(curPl(n)),people=Math.max(1,popNow(n,now)*1e6);
  const rows=txEffects(n,now).map(([l,s,c,w])=>`<li class="tx-e${c?' tx-'+c:''}"><span class="tx-e-l">${esc(l)}</span><b class="tx-e-s">${esc(s)}</b><span class="tx-e-w">${esc(w)}</span></li>`).join('');
  return `<section class="section tx-w" id="gv-txw" aria-labelledby="gv-txw-h"><h2 class="h2" id="gv-txw-h">What your income tax does</h2>
    <p class="tx-lead">Income tax is the share of ${esc(n.name)}’s output the state takes in and spends: <b>${esc(pctS(t))}</b>, or ${esc(fmtBig(g*t/100))} ${cur} a year (${esc(fmt0(g*t/100/people))} ${cur} a citizen). The budget below decides how it is shared out; the rate decides how much there is to share. ${/^[aeiou]/.test(txGovSize(t))?'An':'A'} ${esc(txGovSize(t))} government.</p>
    ${txGauge(n,now)}
    <ul class="tx-es">${rows}</ul>
    <p class="hint">Most edicts that spend on something add a point or two of tax, and far fewer take it away: motions that move tax are marked <span class="tx-mk up">Tax ▲</span> or <span class="tx-mk dn">Tax ▼</span>. On its own, tax eases back toward ${DRIFT_TO.tax}%, twice as fast above ${TX_GROW}%.</p>
    <p class="row"><button type="button" class="linkish small" data-act="go" data-v="government" data-dl="tax:gv-txl">See where it came from</button><button type="button" class="linkish small" data-act="go" data-v="help" data-dl="sel:help:#hh-tax">More in How to play</button></p>
  </section>`;
}
const TX_KIND={e:'Edicts',c:'Crises',b:'Cabinet briefings',d:'Tax decrees',s:'Spending cuts'};
function txLedgerName(n,g){
  if(g.k==='b'){const it=GV_BRIEF.concat(TX_BRIEF).find(x=>x.id===g.id);return it?`Briefing from the ${PF[it.pf][2]}`:'A cabinet briefing';}
  const is=ISSUE_BY_ID[g.id];return is?fill(is.t,n,{}):'An edict';
}
function txLedgerSec(n,now){
  const R=txLedger(n,now),sg=v=>{const r=Math.round(v*10)/10;return (r>0?'+':r<0?'−':'')+fmt1(Math.abs(r));};
  const head=`<section class="section tx-l" id="gv-txl" aria-labelledby="gv-txl-h"><h2 class="h2" id="gv-txl-h">Where your income tax came from</h2>`;
  if(!R.L.length)return head+`<p class="hint">Nothing has moved your income tax since this ledger began. Edicts, crises, briefings and decrees that change it are listed here for ${TX_LEDGER_DAYS} days.</p></section>`;
  const rows=Object.keys(TX_KIND).filter(k=>R.src[k]&&(R.src[k].n||Math.abs(R.src[k].d)>=0.05)).map(k=>[TX_KIND[k],R.src[k].d,R.src[k].n]);
  rows.push([`Easing back toward ${DRIFT_TO.tax}%, and everything else`,R.other,0]);
  const max=Math.max(0.5,...rows.map(r=>Math.abs(r[1])));
  const kept=[[R.stop.c,'kept out by your ceiling'],[R.stop.t,'kept out by your Treasury'],[R.stop.f,'kept out by funding edicts without new taxes']].filter(x=>x[0]>=0.05);
  return head+`<p class="tx-l-sum">Since ${esc(fmtDate(R.t0))}: <b>${esc(pctS(R.from))}</b> → <b>${esc(pctS(R.cur))}</b>, ${esc(sg(R.cur-R.from))} points.</p>
    <ul class="tx-lr">${rows.map(([l,d,c])=>`<li><span class="tx-lr-l">${esc(l)}${c?` <small>(${c})</small>`:''}</span><span class="tx-lr-b" aria-hidden="true"><i class="${d>0?'up':'dn'}" style="width:${(Math.abs(d)/max*100).toFixed(1)}%"></i></span><b class="tx-lr-v ${d>0.004?'up':d<-0.004?'dn':''}">${esc(sg(d))}</b></li>`).join('')}</ul>
    ${kept.length?`<p class="tx-kept">${kept.map(([v,l])=>`<span>${esc(fmt1(v))} points ${esc(l)}</span>`).join('')}</p>`:''}
    ${R.top.length?`<h3 class="gv-th">The largest</h3><ul class="tx-top">${R.top.map(g=>`<li><span>${esc(txLedgerName(n,g))}${g.n>1?` <small>×${g.n}</small>`:''}</span><b class="${g.d>0?'up':'dn'}">${esc(sg(g.d))}</b></li>`).join('')}</ul>`:''}
    <p class="hint">The last ${TX_LEDGER_DAYS} days, up to ${TX_LEDGER_MAX} changes. Tax rises go up on the rate, cuts down; the rest is the rate easing back toward ${DRIFT_TO.tax}% between them, and anything else that moved it.</p>
  </section>`;
}
function txFinLine(n){
  const f=txFin(n),m=f.m;if(!m)return '';
  const bits=[f.pts?'tax cuts by decree go 1 point further':'',f.md?'tax decrees cost 1 mandate less':''].filter(Boolean);
  return `<p class="tx-fin">Finance Minister <b>${esc(m.nm)}</b> (skill ${m.sk} of 5, loyalty ${m.lo}): ${bits.length?esc(list(bits))+'.':'no help with tax decrees.'} <span class="hint">A Finance Minister with skill 4 or more makes cuts go 1 point further; with loyalty 60 or more, tax decrees cost 1 mandate less.</span></p>`;
}
function txSpendSec(n,now){
  const b=budgetSorted(n),k=BUDGET.some(x=>x[0]===S.gvTxsK)?S.gvTxsK:b[0].k;S.gvTxsK=k;
  const p=txSpendPlan(n,k,now),c=mdCost(n,'txs'),ok=mdOk(n,'txs',now),w=txSpendWait(n,now);
  const opts=BUDGET.slice().sort((p1,q)=>p1[1].localeCompare(q[1])).map(([q,l])=>`<option value="${q}"${q===k?' selected':''}>${esc(l)}</option>`).join('');
  const pv=!p?'':p.none?`${gvBudName(k)} has no spending to cut.`:p.floor?`Income tax is at ${GV_TAX_LO}% or less: a decree can cut it no further.`
    :`${gvBudName(k)} ${pctS(p.shareA)} → ${pctS(p.shareB)} of the budget; income tax ${pctS(p.t0)} → ${pctS(p.t1)}.${p.part?` It has only ${p.pts} points to give.`:''}${Object.keys(p.e).length?' '+gvFxText(p.e)+'.':''}${p.trim.length?` ${list(p.trim.map(gvBudName))} is trimmed to keep within its cap.`:''}`;
  return `<section class="section tx-s" id="gv-txs" aria-labelledby="gv-txs-h"><h2 class="h2" id="gv-txs-h">Spending cut</h2>
    <p class="hint">Take up to ${TX_S_PTS} points of the budget from one department, and income tax falls by the same part, so every other department keeps its money. It costs ${c} mandate, and the department’s own score moves by one. One every 3 days, or as often as your mandate allows while income tax is above ${TX_GROW}%.</p>
    ${S.gvTxsMsg?`<p class="war-msg" role="status"><span>${esc(S.gvTxsMsg)}</span>${S.gvTxsFx&&Object.keys(S.gvTxsFx).length?' '+gvFxHtml(S.gvTxsFx)+'.':''}</p>`:''}
    <div class="gv-shift-row"><label class="lbl" for="gv-txs-k">Cut<select class="input" id="gv-txs-k">${opts}</select></label></div>
    <p class="gv-shift-pv" aria-live="polite">${esc(pv)}</p>
    <div class="row"><button type="button" class="btn" data-act="gv-txs"${ok&&!w&&p&&!p.none&&!p.floor?'':' disabled'}>Cut by decree ${gvCost(c)}</button>${w?`<span class="hint">${esc(`The next in ${fmtWait(w)}.`)}</span>`:ok?'':`<span class="hint">${esc(mdShort(n,'txs',now))}</span>`}</div>
  </section>`;
}
function txCapSec(n,now){
  const c0=txCapOf(n),t=gvTaxNow(n,now),c=mdCost(n,'txc'),ok=mdOk(n,'txc',now),w=txCapWait(n,now);
  const pick=Number.isFinite(+S.gvTxcV)&&+S.gvTxcV>=TX_CAP_MIN?+S.gvTxcV:c0!=null?c0:Math.max(TX_CAP_MIN,Math.min(TX_CAP_MAX,40));S.gvTxcV=pick;
  const opts=[];for(let v=TX_CAP_MIN;v<=TX_CAP_MAX;v+=5)opts.push(`<option value="${v}"${v===pick?' selected':''}>${v}%</option>`);
  return `<section class="section tx-c" id="gv-txc" aria-labelledby="gv-txc-h"><h2 class="h2" id="gv-txc-h">Tax ceiling</h2>
    <p class="hint">A law that income tax may not rise above a rate you choose, from ${TX_CAP_MIN}% to ${TX_CAP_MAX}%. Edicts, crises and briefings cannot take it past the ceiling, and it no longer eases up past it. It does not cut tax that is already higher: that has to come down first. Setting or changing it costs ${c} mandate, once a week; lifting it is free.</p>
    <p class="tx-c-now">${c0!=null?`In force: <b>${c0}%</b>.${t>c0+0.05?` Income tax stands at ${esc(pctS(t))}, so for now it can only fall.`:''}`:'No ceiling: edicts may raise income tax as far as they go.'}</p>
    ${S.gvTxcMsg?`<p class="war-msg" role="status">${esc(S.gvTxcMsg)}</p>`:''}
    <div class="gv-shift-row"><label class="lbl" for="gv-txc-v">Ceiling<select class="input" id="gv-txc-v">${opts.join('')}</select></label></div>
    <div class="row"><button type="button" class="btn" data-act="gv-txc"${ok&&!w&&pick!==c0?'':' disabled'}>${c0!=null?'Change the ceiling':'Set the ceiling'} ${gvCost(c)}</button>${c0!=null?'<button type="button" class="btn ghost" data-act="gv-txc-off">Lift the ceiling</button>':''}${w?`<span class="hint">${esc(`The next change in ${fmtWait(w)}.`)}</span>`:ok?'':`<span class="hint">${esc(mdShort(n,'txc',now))}</span>`}</div>
  </section>`;
}
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='gv-txs'){gvTxs(S.gvTxsK);return;}
  if(a==='gv-txc'){gvTxCap(S.gvTxcV);return;}
  if(a==='gv-txc-off'){gvTxCap(0);return;}
  if(a==='tx-free'){const id=el.dataset.id,o=+el.dataset.o;if(!id||!Number.isInteger(o))return;const f=S.txFree&&S.txFree.id===id?S.txFree:{id,o:[]};
    f.o=f.o.includes(o)?f.o.filter(x=>x!==o):f.o.concat(o);S.txFree=f;render();
    const b=document.querySelector(`[data-act="tx-free"][data-id="${CSS.escape(id)}"][data-o="${o}"]`);if(b)b.focus({preventScroll:true});return;}
});
document.addEventListener('change',e=>{
  const t=e.target;if(!t||!t.id)return;
  if(t.id==='gv-txs-k'){S.gvTxsK=t.value;S.gvTxsMsg='';S.gvTxsFx=null;render();document.getElementById('gv-txs-k')?.focus({preventScroll:true});}
  else if(t.id==='gv-txc-v'){S.gvTxcV=+t.value;S.gvTxcMsg='';render();document.getElementById('gv-txc-v')?.focus({preventScroll:true});}
});
/* the Budget tab: the tax first, then the decrees, then where it came from, then the budget as before */
gvBudget=(f=>function(n,now){
  const h=f.apply(this,arguments);let add='';
  try{add=txExplainSec(n,now);}catch(e){console.warn('txExplainSec',e);}
  const i=h.indexOf('<section class="section" id="gv-bud"');if(i<0||!add)return h;
  let tail='';try{tail=txSpendSec(n,now)+txCapSec(n,now)+txLedgerSec(n,now);}catch(e){console.warn('tx sections',e);}
  return h.slice(0,i)+add+h.slice(i).replace(/(<section class="section gv-tax"[\s\S]*?<\/section>)/,'$1'+tail);
})(gvBudget);

/* ── on an edict: the tax mark, and funding a rise without new taxes ── */
function txOptMarks(n,o,id,i,x){
  if(!n||!n.s||!o||!o.e||n.npc)return '';
  const v=+o.e.tax||0,g=o.g&&o.g.e?+o.g.e.tax||0:0,s=v||g;if(!s)return '';
  const up=s>0,c=txCapOf(n),t=+n.s.tax||0,held=up&&v>0&&c!=null&&t>=c-0.005;
  const lbl=`Tax ${up?'▲':'▼'}${!v&&g?' if it fails':''}${held?` · held at your ${c}% ceiling`:''}`;
  const title=up?(held?`This motion would raise income tax, but your ${c}% ceiling keeps the rise out.`:'This motion raises income tax.'):'This motion cuts income tax.';
  let free='';
  if(v>0&&!held){const r=txRiseOf(n,v,true);
    if(r>=0.05){const on=txFreeOn(id,i),cost=mdCost(n,'txf'),ok=mdOk(n,'txf');
      free=`<button type="button" class="tx-free${on?' on':''}" data-act="tx-free" data-id="${esc(id)}" data-o="${i}" aria-pressed="${on?'true':'false'}"${ok||on?'':' disabled'} title="${esc(ok?`Keep the rise of about ${fmt1(r)} points out for ${cost} mandate: public debt rises instead.`:mdShort(n,'txf'))}">${on?'<span aria-hidden="true">✓</span> ':''}<span>Fund it without new taxes</span> ${gvCost(cost)}</button>`;}}
  return `<p class="tx-opt"><span class="tx-mk ${up?'up':'dn'}${held?' held':''}" title="${esc(title)}">${esc(lbl)}</span>${free}</p>`;
}

/* ── the bell, the record, the paper ── */
function txBand(t){let b=0;for(const e of TX_LINES)if(t>=e)b++;return b;}
function txLineText(line,up,t){
  if(line===TX_GROW)return up?`Income tax has passed ${TX_GROW}%: population growth now slows (${Math.round(Math.max(0,t-TX_GROW)/150*100)}% at ${pctS(t)}), and tax eases back twice as fast.`:`Income tax is back under ${TX_GROW}%: population growth is no longer slowed by it.`;
  if(line===TX_REVOLT)return up?`Income tax has passed ${TX_REVOLT}%: a tax revolt can now break out.`:`Income tax is back under ${TX_REVOLT}%: no more risk of a tax revolt.`;
  return up?`Income tax has passed ${TX_MIG}%: migrants now find it a reason to stay away.`:`Income tax is back under ${TX_MIG}%: it no longer puts migrants off.`;
}
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name||!n.s||OBS)return [];
  const t=+n.s.tax||0,b0=Number.isInteger(n.txn)&&n.txn>=0&&n.txn<=TX_LINES.length?n.txn:null;
  let b=txBand(t);if(b0!=null&&b<b0)b=Math.min(b0,txBand(t+0.5));
  if(b0==null){n.txn=b;return [];}
  if(b===b0)return [];
  n.txn=b;const up=b>b0,line=up?TX_LINES[b-1]:TX_LINES[b];
  n.log=[{t:now,k:'txline',a:String(line),b:up?'up':'down'}].concat(n.log||[]).slice(0,60);
  return [txLineText(line,up,t)];
});
NOTIF_SOURCES.push(n=>(n.log||[]).filter(l=>l.k==='txline').slice(0,4).map(l=>({t:l.t,k:'txline',kl:'Treasury',txt:txLineText(+l.a,l.b==='up',+(n.s&&n.s.tax)||0),go:'government',dl:'tax'})));
try{BELL_ACT.add('txline');}catch(e){}
{const g=['tax','Treasury: income tax passing 45%, 50% or 70%',['txline']];try{if(!NTF_GROUPS.some(x=>x[0]==='tax'))NTF_GROUPS.push(g);}catch(e){}}
logLine=(f=>function(l,n,id){
  if(l&&l.k==='txline')return `Income tax ${l.b==='up'?'passed':'fell back under'} ${esc(String(l.a))}%.`;
  if(l&&l.k==='tax'){const to=isFinite(+l.b)&&l.b!==''?pctS(+l.b):'';
    if(l.a==='scut'){const [pts,k]=String(l.fx||'').split('|');let d='a department';try{d=gvBudName(k);}catch(e){}return `${d} spending was cut by decree${to?`, and income tax fell to ${to}`:''}.`;}
    if(l.a==='cap')return `Income tax was capped at ${esc(String(l.b))}%.`;
    if(l.a==='uncap')return `The ${esc(String(l.b))}% tax ceiling was lifted.`;
    if(l.a==='cut'||l.a==='raise')return `Income tax was ${l.a==='cut'?'cut':'raised'} by decree${to?`, to ${to}`:''}.`;}
  return f.apply(this,arguments);
})(logLine);
HAP_SOURCES.push((x,now)=>(x.n.log||[]).filter(l=>l.k==='tax'&&l.t>=(x.n.mvAt||0)&&(l.a==='scut'||l.a==='cap')).map(l=>({t:l.t,txt:l.a==='cap'?`${nationLink(x.id,x.n.name,x.me)} capped income tax at ${esc(String(l.b))}%.`
  :`${nationLink(x.id,x.n.name,x.me)} cut ${(()=>{try{return esc(gvBudName(String(l.fx||'').split('|')[1]).toLowerCase());}catch(e){return 'a department’s';}})()} spending by decree${isFinite(+l.b)&&l.b!==''?`, and income tax to ${esc(pctS(+l.b))}`:''}.`})));
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||ctx.reg!==REG.id)return [];
  const out=[],inW=t=>typeof t==='number'&&t>=ctx.from&&t<ctx.to&&t<=ctx.now;
  for(const x of allNations()){if(x.npc||!x.n||!x.n.name)continue;const n=x.n,mv=n.mvAt||0,N=dspClean(n.name,40);
    for(const l of n.log||[]){if(!l||l.k!=='tax'||!inW(l.t)||l.t<mv||(l.a!=='scut'&&l.a!=='cap'))continue;const k='tx:'+x.id+':'+l.t+':'+l.a;
      if(l.a==='cap')out.push({k,t:l.t,sec:'business',kick:'Taxes',h:`${N} caps income tax at ${dspClean(l.b,4)}%`,b:`${N} has passed a law that income tax may not rise above ${dspClean(l.b,4)}%. Department heads have been asked to “find savings”; one has already found a sofa.`,who:[x.id],w:4,go:'government'});
      else{const [pts,dk]=String(l.fx||'').split('|');let D='a department';try{D=gvBudName(dk);}catch(e){}
        out.push({k,t:l.t,sec:'business',kick:'Taxes',h:`${N} cuts ${dspClean(D,30).toLowerCase()} spending`,b:`By decree, ${N} has taken ${dspClean(pts,5)||'some'} points of its budget from ${dspClean(D,30).toLowerCase()} and cut income tax${isFinite(+l.b)&&l.b!==''?` to ${pctS(+l.b)}`:''} to match. The rest of the government keeps its money, and is keeping its head down.`,who:[x.id],w:4,go:'government'});}}}
  return out;
});
/* a link to the tax card from anywhere (the bell, the Nation page, Statistics): data-dl="tax", or tax:<element id> */
dlPlan=(f=>function(spec){
  if(typeof spec==='string'&&(spec==='tax'||spec.startsWith('tax:'))){if(!S.nation||S.nation.npc||OBS)return null;const id=spec.slice(4).replace(/[^\w-]/g,'')||'gv-txw';
    return {view:'government',setup:()=>{GV.tab='budget';},target:'#'+id};}
  return f.apply(this,arguments);
})(dlPlan);

/* ── the record: kept on load ── */
NORM_HOOKS.push((n,d)=>{
  const num=v=>typeof v==='number'&&isFinite(v),now=Date.now();
  if(Array.isArray(d.txl)){const a=d.txl.filter(r=>Array.isArray(r)&&num(r[0])&&r[0]<=now+DAY&&typeof r[1]==='string'&&r[1].length===1&&'ecbds'.includes(r[1])&&num(r[2])&&Math.abs(r[2])<=100&&typeof r[3]==='string'&&r[3].length<=40&&num(r[4])&&r[4]>=0&&r[4]<=100)
    .map(r=>{const e=[r[0],r[1],r[2],r[3],r[4]],x=r[5];if(x&&typeof x==='object'&&!Array.isArray(x)){const o={};for(const q of ['c','t','f'])if(num(x[q])&&x[q]>0&&x[q]<=100)o[q]=x[q];if(Object.keys(o).length)e.push(o);}return e;}).slice(-TX_LEDGER_MAX);
    if(a.length)n.txl=a;}
  if(d.txc&&typeof d.txc==='object'&&num(d.txc.t)){const c={t:Math.min(d.txc.t,now+DAY)};if(num(d.txc.v)&&d.txc.v>=TX_CAP_MIN&&d.txc.v<=TX_CAP_MAX)c.v=Math.round(d.txc.v);n.txc=c;}
  if(d.txk&&typeof d.txk==='object'){const k={};for(const q of ['c','r','s'])if(num(d.txk[q])&&d.txk[q]>0)k[q]=Math.min(d.txk[q],now+DAY);if(Object.keys(k).length)n.txk=k;}
  if(Array.isArray(d.txb)&&num(d.txb[0])&&num(d.txb[1])&&d.txb[0]>0)n.txb=[Math.min(d.txb[0],200),Math.min(d.txb[1],now+DAY)];
  if(Number.isInteger(d.txn)&&d.txn>=0&&d.txn<=TX_LINES.length)n.txn=d.txn;
});

/* ── the Finance Minister's tax briefing: above 50%, once a week, on a day of the nation's own ── */
const TX_BRIEF=[
{id:'fin-tax-list',pf:'fin',q:'{FIN} arrives with a list headed “Things We Could Stop Paying For”. It runs to nine pages, starts with the Ministry of Moderate Weather and ends with a grant for a bridge that was never built. Cutting all of it, says {FIN}, would take a real slice off income tax.',o:[
  {t:'Cut the whole list',e:{tax:-6,equal:-1,happy:-1,cab:{fin:4}},r:'Income tax falls six points. The Ministry of Moderate Weather holds a farewell party, in light drizzle.'},
  {t:'Cut the first three pages',e:{tax:-3,health:-1,cab:{fin:2}},r:'Income tax falls three points. Nobody misses pages one to three, although a hospital car park now closes at six.'},
  {t:'Keep paying for all of it',e:{md:1,cab:{fin:-3}},r:'The list goes back into {FIN}’s briefcase, a little more creased than before.'}]},
{id:'fin-tax-freeze',pf:'fin',q:'{FIN} proposes a hiring freeze: no civil servant who retires is replaced for a year. The unions call it “death by retirement party”. The Treasury says it would bring income tax down.',o:[
  {t:'Freeze every ministry',e:{tax:-5,corrupt:-1,safety:-1,cab:{fin:3,all:-1}},r:'Income tax falls five points. The retirement parties grow longer, and nobody turns the lights off afterwards.'},
  {t:'Freeze head office only',e:{tax:-2,corrupt:-1,cab:{fin:1,int:-2}},r:'Income tax falls two points. Head office now runs on one receptionist and a very determined kettle.'},
  {t:'Hire as usual',e:{happy:1,cab:{fin:-4}},r:'Every desk is filled again by Friday. {FIN} sends the cabinet a chart, in red.'}]},
{id:'fin-tax-sell',pf:'fin',q:'A shipping group has offered to buy the state’s half of {N}’s national airline. {FIN} says the money would pay for a cut in income tax for years. The pilots have threatened to fly only to places they like.',o:[
  {t:'Sell it all',e:{tax:-6,econ:2,tour:-2,cab:{fin:3}},r:'Income tax falls six points. The airline’s new owners repaint the planes grey and drop the in-flight biscuit.'},
  {t:'Sell a quarter',e:{tax:-3,econ:1,tour:-1,cab:{fin:1}},r:'Income tax falls three points, and the state keeps a seat on the board, by the window.'},
  {t:'Keep the airline',e:{tour:1,md:1,cab:{fin:-3}},r:'The national airline stays national, biscuit and all.'}]}
];
function txBriefFor(n,now,d){
  if(!n||n.npc||!n.s||gvTaxNow(n,now)<TX_GROW)return null;
  const no=bfDayNo(d),h=hash(String(n.seed||'1')+':txbf')%7;if((no+h)%7!==0)return null;
  return TX_BRIEF[Math.floor(no/7)%TX_BRIEF.length];
}
gvBriefToday=(f=>function(n,now){const t=f.apply(this,arguments);try{const it=txBriefFor(n,now,t.d);if(it)return {d:t.d,pf:it.pf,it};}catch(e){}return t;})(gvBriefToday);
gvBriefState=(f=>function(n,now){const st=f.apply(this,arguments);try{const b=n&&n.brf;if(b&&b.d===st.d){const it=TX_BRIEF.find(x=>x.id===b.i);if(it)return {d:st.d,pf:it.pf,it,done:true,a:b.a};}}catch(e){}return st;})(gvBriefState);

/* ── the Treasury ── */
Object.assign(BUILDINGS,{
  treasury:{n:'Treasury',c:'wealth',one:1,ugx:1,icon:'treasury',needB:['market'],
    d:`Tax rises from edicts, crises and briefings are ${Math.round(TX_TRS_F[0]*100)}% smaller, up to ${Math.round((TX_TRS_F[0]+TX_TRS_UG*5)*100)}% with all five upgrades. Retooled to the Exchequer: ${Math.round(TX_TRS_F[1]*100)}%. Uses 1 goods a day. Needs a Market Hall. One per nation.`,
    q:'Ledgers to the ceiling, a vault nobody has opened since the coronation, and a clerk who adds up in three currencies at once.',cost:{timber:25,goods:20,iron:5},h:6,up:{goods:1}}
});
BTIER.treasury={2:{n:'Exchequer',cost:{food:416,timber:120,iron:30,goods:120},h:24,ug:2,uh:1.5,lines:{
  audit:{n:'Audit Office',s:'tax rises 50% smaller, rising to 60% at gold II, and every tax decree 1 mandate cheaper',d:'Tax rises from edicts, crises and briefings are 50% smaller, and tax decrees cost 1 mandate less. Uses 2 goods a day.',up:{goods:2}},
  bank:{n:'State Bank',s:'tax rises 50% smaller, rising to 60% at gold II, and your economy +2%, rising to +4%',d:'Tax rises from edicts, crises and briefings are 50% smaller. Your economy +2%. Uses 2 goods a day.',prosper:0.02,up:{goods:2}}}}};
{const m=MILESTONES.find(m=>m.p===6);if(m)m.b=(m.b||[]).concat(TX_TRS);}
Object.assign(DC_GLYPH,{
  treasury:{w:5,h:3.5,f:(q,x)=>{q.box('face',x,4.4,2.1,{flat:1});q.poly('roof',[[x-0.2,-2.1],[x+2.2,-3.3],[x+4.6,-2.1]],{ol:1});
    for(const cx of [0.45,1.35,2.75,3.65])q.rect('cut',x+cx,-1.7,0.3,1.7);q.rect('back',x+1.9,-1.2,0.6,1.2,{ol:1});}}
});
BLD_ICO.treasury='<path d="M3.5 20.5h17"/><path d="M4 9.5 12 4.5l8 5Z"/><path d="M5 12h14"/><path d="M6.5 20.5V12M17.5 20.5V12"/><circle cx="12" cy="16" r="2.6"/><path d="M12 14.6v2.8"/>';

/* ── the tax revolt: a crisis above 70%, at most every 10 days (after every edict before it, so no number moves) ── */
const TX_CRS=[
{id:'crs-tax-march',c:'econ',crs:1,cb:1,cbm:'FIN',req:n=>n.s.tax>=70,t:'The Taxpayers’ March',q:'Income tax in {N} has passed seventy percent, and this morning forty thousand taxpayers marched on {CAP} carrying their payslips, which they have pinned to the railings of the Treasury in a long, rustling wall. The march’s organiser, a retired bus driver named Agnieszka Thornbury-Osei, says nobody goes home until taxes come down. Several marchers have brought tents.',o:[
 {t:'“Cut income tax by ten points, today,” says Finance Minister {FIN}. “They are right, and the Treasury knows it. The departments will have to tighten their belts.”',e:{tax:-10,happy:3,equal:-2,health:-1,edu:-1},fx:'income tax in {N} was cut by ten points after forty thousand taxpayers marched on {CAP}'},
 {t:'“Four points now, and a commission on the rest,” says Interior Minister {INT}. “Enough to send them home, not enough to empty the hospitals.”',e:{tax:-4,happy:1,corrupt:1},fx:'{N} cut income tax by four points and set up a commission on the rest, and the marchers went home'},
 {t:'“Not one point,” says Treasury Secretary Bartholomew Quayle. “Taxes pay for everything they enjoy. The railings will survive.”',e:{happy:-3,safety:-2,crime:2,pol:-1},fx:'the government of {N} refused to cut taxes, and the payslips are still pinned to the Treasury railings'}]},
{id:'crs-tax-strike',c:'econ',crs:1,cb:1,cbm:'FIN',req:n=>n.s.tax>=70,t:'Nobody Has Paid Since Monday',q:'Shopkeepers in eleven towns across {N} have stopped collecting tax, and their customers have stopped paying it. The strike began in a bakery, spread to the hardware shops and has now reached the Chamber of Commerce, which has voted to “pay what we owe in a biscuit tin, once taxes are fair”. The Revenue says the tin is not legal tender.',o:[
 {t:'“Ten points off income tax, at once,” says Finance Minister {FIN}. “A strike we cannot win is a strike we should end.”',e:{tax:-10,econ:2,equal:-2,health:-1},fx:'{N} cut income tax by ten points, and the biscuit tins went back on the shelves'},
 {t:'“Five points off, and no fines for anyone who pays by Friday,” says Interior Minister {INT}.',e:{tax:-5,corrupt:1,safety:-1},fx:'{N} cut income tax by five points and forgave a week of unpaid tax, and the shops reopened their tills'},
 {t:'“Send the inspectors door to door,” says Revenue director Philippa Dunstable-Okoro. “The law is the law, biscuits or no biscuits.”',e:{civil:-2,happy:-3,safety:-1,pol:-1},fx:'tax inspectors went door to door in eleven towns of {N}, and came back with a great many biscuit tins'}]}
];
for(const is of TX_CRS){ISSUES.push(is);is.no=ISSUES.length;ISSUE_BY_ID[is.id]=is;is.nbx=false;}
CRS_ISSUES.splice(CRS_ISSUES.length,0,...TX_CRS);
/* above 70%, a revolt comes before any other crisis, unless one was dealt with in the last ten days */
crsPick=(f=>function(m,s){
  try{if(m&&m.s&&+m.s.tax>=TX_REVOLT){const on=new Set((m.inbox||[]).map(x=>x.id)),last=issLast(m),today=issDay(s);
    const c=TX_CRS.filter(i=>!on.has(i.id)&&regionIssueOk(i)&&safeReq(i,m));
    const recent=TX_CRS.some(i=>{const L=last.get(i.id);return L&&today-L.d<TX_REVOLT_DAYS;});
    if(c.length&&!recent)return c[Math.floor(rng(hash(String(m.seed||m.name||'')+':txr:'+s))()*c.length)].id;}}catch(e){}
  return f.apply(this,arguments);
})(crsPick);

/* ── How to play ── */
HELP_EXT.push({k:'tax',t:'Income tax',body:()=>`<p>Income tax is the share of your nation’s output that the state takes in and spends. Your budget decides how it is shared out between the departments; the rate decides how much there is to share. Government › Budget shows it on a gauge, with what it does at the rate you have.</p>
<ul><li><b>What it does.</b> Above ${TX_GROW}%, population growth slows (a third slower at 100%). Above ${TX_MIG}%, migrants are put off. Below ${TX_FUND}%, public services are underfunded: Statistics count fewer doctors, police officers and teachers. Between ${TX_SWEET[0]}% and ${TX_SWEET[1]}%, your mandate refills 25% faster. Above ${TX_REVOLT}%, a tax revolt can break out as a crisis. Income tax does not touch happiness, approval, income or output: the state spends all it takes in. That is why a nation can live with 80%.</li>
<li><b>Why it rises.</b> Most edict motions that spend on something add a point or two of tax, and far fewer take it away. Motions that move it are marked Tax ▲ or Tax ▼. Government › Budget lists where your tax came from over the last ${TX_LEDGER_DAYS} days.</li>
<li><b>Easing back.</b> On its own, income tax eases back toward ${DRIFT_TO.tax}% after every change: 1.5% of the gap a day, 3% while it is above ${TX_GROW}%.</li>
<li><b>Bringing it down.</b> A tax cut by decree takes 3 points below 40%, 5 from 40% to 60% and 8 above 60%: one every 3 days, or as often as your mandate allows while tax is above ${TX_GROW}%. A spending cut takes up to ${TX_S_PTS} points of the budget from one department, and the tax with it. Edicts offering cuts come from 30% and 45%, and above ${TX_GROW}% your Finance Minister brings one a week.</li>
<li><b>Keeping it down.</b> A tax ceiling (${TX_CAP_MIN}% to ${TX_CAP_MAX}%, changed once a week) stops edicts, crises and briefings raising tax past it. On a motion that would raise tax, <i>Fund it without new taxes</i> keeps the rise out for 1 mandate, and public debt rises instead. A Treasury (it needs a Market Hall) makes tax rises ${Math.round(TX_TRS_F[0]*100)}% smaller, ${Math.round((TX_TRS_F[0]+TX_TRS_UG*5)*100)}% at gold and ${Math.round(TX_TRS_F[1]*100)}% as the Exchequer.</li>
<li><b>Your Finance Minister.</b> With skill 4 or more, tax cuts by decree go 1 point further; with loyalty 60 or more, tax decrees cost 1 mandate less.</li></ul>`});
{const c=HELP_CH.find(x=>x[0]==='rule');if(c&&!c[2].includes('tax')){const i=c[2].indexOf('cab');c[2].splice(i<0?c[2].length:i+1,0,'tax');}}
HELP_SUM.tax='What income tax does, why it rises, and every way to bring it down and keep it down.';
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.tax={txDriftCalc,txDriftAt,txCapOf,txRiseOf,txTreasury,txFin,txDisc,txCutSize,txClocks,txSpendPlan,txSpendWait,txLedger,txNote,txDebt,txBand,txBriefFor,TX_BRIEF,TX_CRS,TXS:()=>TXS};}catch(e){}

/* ───────── a fallen nation stands still (29 November 2026) ─────────
   A player asked why nations destroyed in war went on gaining people and growing richer with no land at all. Every figure
   the game works out from the time gone by kept running from the record as last saved: the population (popNow, growth),
   Productivity and Density (gcDays) and the materials (stockNow). The map left the fallen nation out (territory), but the
   Census, the Region page and its own page went on growing it as if nothing had happened. The owner: a fallen nation
   should look fallen, and gain nothing until it rises again.
   - wrFrozenOf(n): the fall that ended a record's nation (wrFellOf: its last capital), the record known by its id
     (FADE_ID, set as the region's records are read) or, for this player's own record and the copies a save makes, by its
     founding. A nation that rises again is a new founding, which the fall no longer matches, so it grows from then on.
   - The clock of every such figure stops at the fall (F.ft): popNow, gcDays and stockNow are asked about the moment it
     fell, not now, and growth and totalGrowth are nil. A record its player saved after the fall stays as it was saved,
     and counts no more people than its history did at the fall (wrFzHistPop).
   - Every link to its page (data-act="visit") carries data-fl, drawn as a Fallen mark (CSS; Tombée in French), and its
     page tells of the fall (wrFallenVisit) instead of describing a living nation.
   - Its player's own game brings no new edicts, and the pages where a nation grows (WR_FZ_VIEWS) show the fall screen.
   - jobs/fx/daily.mjs values its currency as it stood at the fall (fellAt). */
const WR_FZ=new WeakMap(),WR_FZ_VIEWS=['issues','cities','diplomacy','war','trade','government','games','explore'];
/* the region's records by object: a record rewritten as it was read (the capital moves: wrRewrite in dormSift) carries no
   FADE_ID of its own */
let wrFzRev={w:null,h:null,m:new WeakMap()};
function wrFzWorldId(n){
  if(wrFzRev.w!==S.world||wrFzRev.h!==HIDN.w){const m=new WeakMap();for(const L of [HIDN.w,S.world])for(const id of Object.keys(L||{}))if(L[id]&&typeof L[id]==='object')m.set(L[id],id);wrFzRev={w:S.world,h:HIDN.w,m};}
  return wrFzRev.m.get(n)||null;
}
function wrFzId(n){
  const id=FADE_ID.get(n)||wrFzWorldId(n);if(id)return id;
  const me=S.nation;if(me&&!OBS&&(n===me||(+n.founded||0)===(+me.founded||0)&&n.name===me.name))return myId();
  return typeof n._civicId==='string'&&n._civicId?n._civicId:null;
}
function wrFrozenOf(n){
  if(!n||typeof n!=='object'||n.npc||!WR.docs||!WR.docs.size)return null;
  /* kept while the falls, the player and the region's records stay as they are: a record is read (and rewritten) before
     it takes its place among them */
  const c=WR_FZ.get(n);if(c&&c.r===WR.rev&&c.u===S.uid&&c.w===S.world&&c.h===HIDN.w)return c.F;
  let F=null;try{const FL=wrEndsAt(null);if(FL.length){const id=wrFzId(n);if(id)F=wrFellOf(id,n,FL);}}catch(e){F=null;}
  WR_FZ.set(n,{r:WR.rev,u:S.uid,w:S.world,h:HIDN.w,F});return F;
}
/* the moment a record's figures are worked out at: now, or its fall */
function wrFzAt(n,now){const t=now||Date.now(),F=n&&!n.npc?wrFrozenOf(n):null;return F&&F.ft<t?F.ft:t;}
/* a record saved after its fall (by a game from before this, or before the region's falls had arrived) counts no more
   people than its history did at the fall (recordHistory: every 3 hours) */
function wrFzHistPop(n,F){if(!(+n.popAt>F.ft)||!Array.isArray(n.hist))return Infinity;let p=Infinity;for(const h of n.hist)if(h&&+h.t<=F.ft&&+h.p>0)p=+h.p;return p;}
popNow=(f=>function(n,now){
  if(!n||n.npc)return f.apply(this,arguments);const F=wrFrozenOf(n);if(!F)return f.apply(this,arguments);
  return Math.max(0.1,Math.min(f.call(this,n,wrFzAt(n,now)),wrFzHistPop(n,F)));
})(popNow);
growth=(f=>function(n){return n&&!n.npc&&wrFrozenOf(n)?0:f.apply(this,arguments);})(growth);
totalGrowth=(f=>function(n){return n&&!n.npc&&wrFrozenOf(n)?0:f.apply(this,arguments);})(totalGrowth);
gcDays=(f=>function(n,now){if(!n||n.npc||!wrFrozenOf(n))return f.apply(this,arguments);return f.call(this,n,wrFzAt(n,now));})(gcDays);
stockNow=(f=>function(n,now){
  if(!n||n.npc||!wrFrozenOf(n))return f.apply(this,arguments);
  const t=now||Date.now(),at=+n.stockAt||t;return f.call(this,n,Math.max(Math.min(at,t),wrFzAt(n,t)));
})(stockNow);
/* its player: no new edicts, and the fall screen where the nation would grow */
function wrFzMine(n){return !!n&&!OBS&&!PV&&!!wrFrozenOf(n)&&wrFzId(n)===myId();}
syncInbox=(f=>function(n,now){if(n&&Array.isArray(n.inbox)&&wrFzMine(n))return n;return f.apply(this,arguments);})(syncInbox);
mainView=(f=>function(v,now){
  if(WR_FZ_VIEWS.includes(S.view)&&!OBS&&!PV){const F=myFall();if(F)try{return wrFallenView(F);}catch(e){console.warn('fallen',e);}}
  return f.apply(this,arguments);
})(mainView);
/* ── the Fallen mark: every link to a fallen nation's page, wherever it is drawn ── */
let wrFlMemo={w:null,r:-1,u:null,me:null,ids:new Set()};
function wrFlIds(){
  const M=wrFlMemo;if(M.w===S.world&&M.r===WR.rev&&M.u===S.uid&&M.me===S.nation)return M.ids;
  const ids=new Set();
  try{if(WR.docs&&WR.docs.size&&wrEndsAt(null).length){for(const id of Object.keys(S.world||{}))if(wrFrozenOf(S.world[id]))ids.add(id);if(S.nation&&!OBS&&myFall())ids.add(myId());for(const id of npcDown(null))ids.add(id);}}catch(e){}
  wrFlMemo={w:S.world,r:WR.rev,u:S.uid,me:S.nation,ids};return ids;
}
function wrFlMark(h){
  if(typeof h!=='string')return h;const ids=wrFlIds();if(!ids.size)return h;
  const w=({fr:'Tombée',es:'Caída'})[uiLang()]||'Fallen';
  return h.replace(/data-act="visit" data-id="([^"]+)"(?! data-fl)/g,(m,id)=>ids.has(id)?m+' data-fl="'+w+'"':m);
}
shell=(f=>function(){const h=f.apply(this,arguments);try{return wrFlMark(h);}catch(e){return h;}})(shell);
rgnListHTML=(f=>function(){const h=f.apply(this,arguments);try{return wrFlMark(h);}catch(e){return h;}})(rgnListHTML);
/* ── its page: the fall, and the figures as they stood that day ── */
function wrFallenVisit(x,F,now){
  const n=x.n,cap=F.cn||n.capital||'its capital',P=popNow(n,now);
  const by=F.a&&findNation(F.a)?nationLink(F.a,nameOf(F.a),F.a===myId()&&!OBS):esc(F.an||'its enemy');
  const acts=[S.mode==='world'&&S.nation&&!OBS?`<button class="btn ghost" data-act="dm-open" data-id="${esc(x.id)}">Leave a letter</button>`:'',OBS&&obsStaff()?`<button class="btn ghost" data-act="admin-inspect" data-id="${esc(x.id)}">Inspect player</button>`:''].filter(Boolean);
  return `<button class="back" data-act="go" data-v="region">← ${REGION}</button>
  <header class="vh wr-fl-head"><p class="eyebrow">Fallen nation</p><h1>${esc(n.name)}</h1><p>On ${esc(fmtDate(F.ft))}${esc(relDays(F.ft))}, the army of ${by} broke through the walls of ${esc(cap)}, and the government of ${esc(fullName(n))} fell. Its land has left the map of ${esc(REGION)}: what its enemies took stays theirs, and the rest lies open.</p></header>
  <div class="dorm-visit wr-fl-visit"><div class="pv"><canvas class="guill" data-seed="${hash(String(n.seed||'1')+':fell')%9973}" data-cx="1.02" data-cy=".97" data-alpha=".3" aria-hidden="true"></canvas><div class="pv-in">
    <span class="dorm-stamp" aria-hidden="true">Fallen</span><div class="flag-frame">${flagSVG(n.flag,'Flag of '+n.name)}</div>
    <dl class="pv-fr dorm-fr"><div><dt>Founded</dt><dd>${esc(fmtDate(n.founded))}</dd></div><div><dt>Fell</dt><dd>${esc(fmtDate(F.ft))}</dd></div><div><dt>Last capital</dt><dd>${esc(cap)}</dd></div><div><dt>Population at the fall</dt><dd>${esc(fmtPop(P))}</dd></div></dl>
  </div></div>
  <div class="dorm-visit-t"><p>Nothing grows in a fallen nation. Its people, its economy and its stores stand as they were on the day it fell, and it holds no land, so it has no place in the region’s affairs.</p><p>Its leader may raise it again, here or in another region. Then it starts afresh, and grows again from that day.</p>${acts.length?`<div class="row" style="margin-top:16px">${acts.join('')}</div>`:''}</div></div>`;
}
visitView=(f=>function(now){
  const x=findNation(S.visit),F=x&&!x.npc&&!x.me?wrFrozenOf(x.n):null;
  if(F)try{return wrFallenVisit(x,F,now||Date.now());}catch(e){console.warn('fallen visit',e);}
  return f.apply(this,arguments);
})(visitView);
/* the browser tests' window into it (EDICTUM_PROBE.WFZ) */
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.WFZ=()=>({WR_FZ_VIEWS,wrFrozenOf,wrFzId,wrFzWorldId,wrFzAt,wrFzHistPop,wrFzMine,wrFlIds,wrFlMark,wrFallenVisit,popNow,stockNow,growth,totalGrowth,gcDays,pdNow,syncInbox,mainView,visitView,rgnListHTML,findNation,allNations});}catch(e){}


/* ───────── dormant decay (29 November 2026) ─────────
   A nation its founder stops playing now fades in stages (FADE, fadeClock and fadeStage in the dormant section; the
   server's side in functions/fade-rules.js):
   - Quiet (14 days): its coasts take peaceful landings, as before (landing parties).
   - Neglected (25 days): its countryside lapses, FADE.rate of it a day, outermost province first and the farthest hexes
     first (fadePlan); territory() lets go of each lapsed claim and conquest (TERR_LAP), so the hex is no man's land.
     For FADE.dibs days after a hex lapses only nations whose land touches the fading nation may claim it (fadeDibs);
     every second hex of no man's land a nation claims costs nothing (a claim carries lp, the nation it lapsed from:
     claimsUsed), and brings some of the people who lived there. A hex it still holds may be taken over without a war,
     beside your own land, for a land credit (the referee's 'abandon' with k 'fade', sealed as w '~fade'), within the
     daily conquest cap. Its wars end (pairWar), its deals lapse and nobody may declare a new war on it; the alliances'
     daily tally lets it go (functions/alliances.js).
   - Unrest (35 days, up to 7 sooner or later by its happiness and civil rights at the last save): a city breaks away
     every 5 days, smallest and farthest first, as a free city with a title and flag of its own (the referee's fc
     'revolt', asked by the first game in the region to see one is due); the capital never does.
   - Dormant (50 days, 30 for a nation played on fewer than 3 days): as before, it leaves the map, and what is left of
     its cities goes with it (until 31 December 2026 they stayed behind as settlements).
   At every stage a peace offer it leaves unanswered takes effect sooner than the 24 hours a nation still being played
   is given: 16 hours quiet, 8 neglected, 1 in unrest, none dormant (PEACE_WAIT_H and peaceWaitMs, read by pairWar for
   the side that owes the answer; functions/war-rules.js and jobs/fx/engine.mjs hold the same figures).
   A founder who comes back before 50 days keeps whatever has not lapsed (fadeBack, on the first save): the lapsed
   claims and conquests and the cities that broke away leave the record, the people who went with them are counted
   out, and the "While you were away" page says what happened. For FADE.reclaim days its own lapsed hexes that are still
   free cost half (as no man's land does), and the breakaway cities start with FADE.gw goodwill towards it.
   Founders are warned by post at 21, 30 and 45 days (jobs/mail), and admins may hold the clock (Admin › Fading).
   Until 8 December 2026 the stages came at 30, 50 and 100 days, the shift was 15 and the letters went at 21, 45 and 90. */
const FADE_PP=0.5,FADE_PP_MAX=0.25,FADE_H=600,FADE_KEEP=3,FADE_ST={active:'Active',quiet:'Quiet',neglect:'Neglected',unrest:'Unrest',dormant:'Dormant'};
const FADE_UI={busy:false,msg:'',show:false,back:null,adm:null,admBusy:false,admErr:'',admAsk:'',admNote:'',admDays:14};

/* ── the order a nation's outer land lapses in: by province, outermost first, then the farthest hexes ── */
const fadeOrderMemo=new WeakMap();
function fadeOrder(n,cap){
  let m=fadeOrderMemo.get(n);if(m&&m.cap===cap)return m;
  const cities=new Set((Array.isArray(n.cities)?n.cities:[]).map(x=>x&&x.c)),seen=new Set(),cells=[];
  const add=c=>{if(!Number.isInteger(c)||c<0||c>=MAP.N||c===cap||cities.has(c)||seen.has(c)||hexDist(c,cap)<=FADE.ring)return;seen.add(c);cells.push(c);};
  for(const e of Array.isArray(n.claims)?n.claims:[])if(e)add(e.c);
  for(const e of Array.isArray(n.conq)?n.conq:[])if(e&&!e.n)add(e.c);
  const P=n.prov&&n.prov.on&&Array.isArray(n.prov.l)?n.prov.l.filter(p=>p&&p.s>=0):[],X=(n.prov&&n.prov.x)||{},pv=new Map(),pd=new Map();
  if(P.length>1){for(const p of P)pd.set(p.id,hexDist(p.s,cap));
    for(const c of cells){let p=X[c]!=null?P.find(q=>q.id===X[c]):null;if(!p){let bd=Infinity;for(const q of P){const d=hexDist(c,q.s);if(d<bd){bd=d;p=q;}}}if(p)pv.set(c,p);}}
  const rk=c=>{const p=pv.get(c);return p?pd.get(p.id):0;},pid=c=>{const p=pv.get(c);return p?p.id:0;},dist=new Map(cells.map(c=>[c,hexDist(c,cap)]));
  cells.sort((a,b)=>(rk(b)-rk(a))||(pid(a)-pid(b))||(dist.get(b)-dist.get(a))||(a-b));
  m={cap,cells,pv};fadeOrderMemo.set(n,m);return m;
}
/* a Neglected nation's plan: its outer land in order (cells), how many have lapsed (k), pd a day from z, at(j) when the
   j-th lapsed, next when the next one does (0 when none is left); null for a nation that is not Neglected */
function fadePlan(n,cap,now){
  if(!n||n.npc||!(cap>=0))return null;now=now||Date.now();
  const c=fadeClock(n,now);if(!c||c.held||c.d<FADE.neglect||now>=c.dz)return null;
  const m=fadeOrder(n,cap),M=m.cells.length;if(!M)return null;
  const pd=Math.max(1,Math.ceil(M*FADE.rate)),z=c.at(FADE.neglect),k=Math.min(M,pd*(Math.floor(c.d-FADE.neglect)+1));
  return {c,cells:m.cells,pv:m.pv,M,pd,z,k,at:j=>z+Math.floor(j/pd)*DAY,next:k<M?z+Math.floor(k/pd)*DAY:0};
}
/* the whole map's lapsed land that nobody has claimed yet, by the nation it lapsed from */
function fadeOpen(T){
  return passGet('fadeOpen',T,()=>{const m=new Map();if(!T||!T.fade)return m;for(const [c,L] of T.fade.lap)if(T.owner[c]===-1){const a=m.get(L.id);if(a)a.push(c);else m.set(L.id,[c]);}return m;});
}

/* ── first pick for the neighbours ── */
const fadeNbMemo=new WeakMap();
/* the nations whose land touches nation id's land, or the land it let lapse */
function fadeNbrs(T,id){
  let m=fadeNbMemo.get(T);if(!m)fadeNbMemo.set(T,m=new Map());if(m.has(id))return m.get(id);
  const i=T.byId[id],out=new Set();
  if(i!==undefined){const touch=c=>{for(let d=0;d<6;d++){const nb=MAP.nbr[c*6+d];if(nb<0)continue;const o=T.owner[nb];if(o>=0&&o!==i)out.add(o);}};
    for(let c=0;c<MAP.N;c++)if(T.owner[c]===i)touch(c);
    if(T.fade)for(const [c,L] of T.fade.lap)if(L.id===id)touch(c);}
  m.set(id,out);return out;
}
/* the lapse that keeps this player off hex c for now (another nation's neighbours have first pick), or null */
function fadeDibs(T,c,now){
  const L=T&&T.fade&&T.fade.lap.size?T.fade.lap.get(c):null;if(!L)return null;now=now||Date.now();
  if(now-L.t>=FADE.dibs*DAY)return null;const mi=T.byId[myId()];if(mi===undefined||T.list[mi].id===L.id)return null;
  return fadeNbrs(T,L.id).has(mi)?null:L;
}
claimOk=(f=>function(T,c){if(!f.apply(this,arguments))return false;try{return !fadeDibs(T,c);}catch(e){return true;}})(claimOk);

/* ── no man's land at half price ── */
/* the nation free hex c lapsed from, or '' */
function fadeNmlOf(T,c){const L=T&&T.fade&&T.fade.lap.size?T.fade.lap.get(c):null;return L&&T.owner[c]===-1?L.id:'';}
/* reclamation: the hexes this nation let lapse, for FADE.reclaim days after it came back */
function fadeReclaim(n,now){
  const e=Array.isArray(n&&n.fade)&&n.fade.length?n.fade[n.fade.length-1]:null;now=now||Date.now();
  if(!e||!Array.isArray(e.h)||!e.h.length||now<e.b||now-e.b>FADE.reclaim*DAY)return null;return {e,set:new Set(e.h),until:e.b+FADE.reclaim*DAY};
}
/* the nation a claim on free hex c now would be marked with (lp): the one it lapsed from, or this one reclaiming */
function fadeNmlFor(T,c,now){const id=fadeNmlOf(T,c);if(id)return id;if(!T||T.owner[c]!==-1)return '';const r=fadeReclaim(S.nation,now);return r&&r.set.has(c)?myId():'';}
/* a claim marked lp is believed when the record of the nation it lapsed from says so (its plan, its past fades, or
   its sleep), or when that record is gone */
function fadeLpOk(e,id,n){
  const src=e&&e.lp;if(!src||typeof src!=='string')return false;
  const inFade=r=>(Array.isArray(r&&r.fade)?r.fade:[]).some(x=>x&&Array.isArray(x.h)&&x.h.includes(e.c)&&e.t>=(+x.z||+x.a||0)-6e4);
  if(src===id)return (Array.isArray(n.fade)?n.fade:[]).some(x=>x&&Array.isArray(x.h)&&x.h.includes(e.c)&&e.t>=x.b-6e4&&e.t<=x.b+FADE.reclaim*DAY);
  const r=src===myId()?S.nation:(docOf(src)||DORM.w[src]||hidDoc(src));if(!r)return true;
  if(inFade(r))return true;
  if(DORM.w[src])return (Array.isArray(r.claims)?r.claims:[]).some(q=>q&&q.c===e.c)||(Array.isArray(r.conq)?r.conq:[]).some(q=>q&&q.c===e.c);
  const cap=cellOf(r.loc),p=cap>=0?fadePlan(r,cap):null;if(!p)return false;
  const j=p.cells.indexOf(e.c);return j>=0&&j<p.k&&p.at(j)<=e.t+6e4;
}
function fadeHalfOf(n,T,i){if(!n||!Array.isArray(n.claims)||!T.list[i])return 0;const id=T.list[i].id;let k=0;for(const e of n.claims)if(e&&e.lp&&T.owner[e.c]===i&&!(T.again&&T.again.has(e.c))&&fadeLpOk(e,id,n))k++;return k;}
/* a hex taken over from a neglected nation costs a land credit, as a claim does */
function fadeTakeOf(n,T,i){if(!n||!Array.isArray(n.conq))return 0;let k=0;for(const e of n.conq)if(e&&e.w==='~fade'&&T.owner[e.c]===i)k++;return k;}
claimsUsed=(f=>function(n,T,i){const u=f.apply(this,arguments);try{return Math.max(0,u-Math.floor(fadeHalfOf(n,T,i)/2))+fadeTakeOf(n,T,i);}catch(e){return u;}})(claimsUsed);
/* a claim that takes no man's land costs less; one the neighbours have first pick of says why it waits */
mpClaimSequence=(f=>function(T,input){
  const r=f.apply(this,arguments);
  try{const now=Date.now();
    for(const b of r.blocked)if(b&&b.c!=null){const L=fadeDibs(T,b.c,now);if(L)b.why=`Neighbours of ${nameOf(L.id)} have the first pick of this hex until ${awayWhen(L.t+FADE.dibs*DAY)}.`;}
    const k=r.cells.filter(c=>fadeNmlFor(T,c,now)).length;
    if(k){const mi=T.byId[myId()],v0=mi===undefined?0:fadeHalfOf(S.nation,T,mi);r.half=k;r.cost=Math.max(0,r.cost-(Math.floor((v0+k)/2)-Math.floor(v0/2)));}
  }catch(e){}
  return r;
})(mpClaimSequence);
/* each new claim on no man's land carries the nation it lapsed from, and some of the people who lived there come too */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||S.mode!=='world'||OBS||PV||!Array.isArray(n.claims))return [];
  const was=new Set((Array.isArray(old&&old.claims)?old.claims:[]).map(e=>e&&e.c)),fresh=n.claims.filter(e=>e&&!was.has(e.c)&&!e.lp);if(!fresh.length)return [];
  let T;try{T=territory();}catch(e){return [];}
  const by=new Map(),me=myId();
  for(const e of fresh){const id=fadeNmlFor(T,e.c,now);if(!id)continue;e.lp=id;if(id!==me){const a=by.get(id);if(a)a.push(e.c);else by.set(id,[e.c]);}}
  let got=0;
  for(const [id,cs] of by){const x=findNation(id);if(!x)continue;const p=fadePlan(x.n,cellOf(x.n.loc),now),per=Math.min(FADE_PP_MAX,FADE_PP*popNow(x.n,now)/Math.max(CORE_HEXES,(p?p.M:0)+CORE_HEXES));
    for(const c of cs){const q=ppN(per);if(q>0&&ppRampAdd(n,q,now,'nml',c,id))got+=q;}}
  return got>=0.001?[`${cpFmt(got)} people who stayed on the land you claimed are counted in, a little each day.`]:[];
});

/* ── taking over a hex a neglected nation still holds ── */
const FADE_WHY={active:'That nation has been heard from: its land is its own again.',fade:'That nation has been heard from: its land is its own again.',hidden:'That nation is hidden while the moderators look into a report.',
  gone:'That nation is no longer in this region.',banned:'Your account is banned.',coming_soon:'This region is not open yet.',maintenance:'This region is closed for maintenance.',nation:'Found your nation first.'};
function fadeToday(n,now){const w=typeof gsWin==='function'?gsWin(now):21*3600000;return (Array.isArray(n&&n.conq)?n.conq:[]).filter(e=>e&&!e.n&&e.t>now-w).length;}
function fadeTakeWhy(T,c,now){
  now=now||Date.now();const o=T.owner[c];if(o<0)return 'Nobody holds this hex.';
  const x=T.list[o],mi=T.byId[myId()];if(mi===undefined||!S.nation)return 'Settle on the map first.';if(o===mi||x.npc||x.hid)return 'Only a neglected nation’s land can be taken over.';
  const k=fadeClock(x.n,now);if(!k||k.held||k.d<FADE.neglect||now>=k.dz)return `${x.n.name} has not been neglected long enough: its land can be taken over after ${FADE.neglect} days without a word.`;
  if(T.isCap[c]||hexDist(c,x.cap)<=FADE.ring)return `The heartland round ${x.n.capital||'its capital'} holds out to the end.`;
  if(cityState(T).byCell.get(c))return 'A city does not change hands this way: left alone long enough, it breaks away on its own.';
  let joins=false;for(let d=0;d<6&&!joins;d++){const nb=MAP.nbr[c*6+d];if(nb>=0&&T.owner[nb]===mi)joins=true;}
  if(!joins)return 'Only a hex beside your own land can be taken over.';
  if(landCredits(S.nation)<1)return 'Taking over a hex costs a land credit, and you have none to spare.';
  const cap=typeof gsCapAt==='function'?gsCapAt(S.nation,now):28;if(fadeToday(S.nation,now)>=cap)return `You have taken ${cap} hexes in the last ${typeof gsWinH==='function'?gsWinH(now):21} hours, the most the referee allows. Try again later.`;
  return '';
}
async function fadeTake(c){
  if(!S.nation||OBS||PV||S.mode!=='world'||FADE_UI.busy)return;
  let T;try{T=territory();}catch(e){return;}const why=fadeTakeWhy(T,c);if(why){FADE_UI.msg=why;updateMapPanel();return;}
  const x=T.list[T.owner[c]];FADE_UI.busy=true;FADE_UI.msg='';updateMapPanel();
  let res={ok:true,t:Date.now()};
  if(S.db){try{const api=await window.claude.use('referee');res=api&&api.abandon?await api.abandon({d:x.id,c,k:'fade'}):{ok:false,why:'none'};}catch(e){res={ok:false,why:(e&&e.code)||'unavailable'};}}
  FADE_UI.busy=false;
  if(!res||!res.ok){FADE_UI.msg=FADE_WHY[res&&res.why]||'The referee could not be asked just now. Try again in a moment.';updateMapPanel();return;}
  if(!S.nation)return;
  const e={c,t:Number(res.t)||Date.now(),d:x.id,w:'~fade'};if(typeof res.s==='string')e.s=res.s;if(typeof res.s2==='string')e.s2=res.s2;
  if(typeof refSig(e)==='string')REF.ok.set(refK(myId(),e),true);
  const n=clone(S.nation);n.conq=dedupeConq((n.conq||[]).concat(e));
  n.log.unshift({t:e.t,k:'fadetk',a:x.id,b:x.n.name,fx:landName(c),c});n.log=n.log.slice(0,60);
  commit(n);FADE_UI.msg='';
  toast(`Settlers from ${S.nation.name} have moved the fences ${placePhrase(c)}. The hex is yours, and ${x.n.name} is in no state to object.`);
  redrawMaps();updateMapPanel();
}

/* ── cities break away ── */
function fadeShift(n){const s=n&&n.s||{},h=Number.isFinite(+s.happy)?+s.happy:50,c=Number.isFinite(+s.civil)?+s.civil:50;return Math.round(clamp((h-50+c-50)/100,-1,1)*FADE.shift);}
/* when its first city breaks away, and how many should have by now (functions/fade-rules.js revoltsDue) */
function fadeRevoltAt(n,k){return k?k.at(FADE.unrest+fadeShift(n)):0;}
function fadeRevoltsDue(n,k,now){if(!k||k.held||now>=k.dz)return 0;const start=FADE.unrest+fadeShift(n);if(k.d<start)return 0;return Math.min(FADE.revoltMax,Math.floor((k.d-start)/FADE.revoltGap)+1);}
function fadeRevolted(id,k){const out=[];try{for(const x of FC.docs.values())if(x.from===id&&x.k==='revolt'&&(!k||x.t>=k.base))out.push(x);}catch(e){}return out.sort((a,b)=>a.t-b.t);}
/* the next city to go: the smallest, then the farthest from the capital */
function fadeNextCity(T,x){
  const i=T.byId[x.id];if(i===undefined)return null;
  const L=cityState(T).all.filter(ct=>ct.active&&ct.hi===i&&ct.fid===x.id&&!ct.cap&&!fcFreeAt(ct.c));
  L.sort((a,b)=>(a.population||0)-(b.population||0)||hexDist(b.c,x.cap)-hexDist(a.c,x.cap)||a.c-b.c);return L[0]||null;
}
let fadeTickAt=0;
async function fadeTick(){
  const now=Date.now();if(!S.db||OBS||PV||S.mode!=='world'||!FC.ready||FC.busy||now-fadeTickAt<4*60000)return;fadeTickAt=now;
  let T;try{T=territory();}catch(e){return;}
  for(const x of T.list){
    if(x.npc||x.hid||x.me)continue;const k=fadeClock(x.n,now);const due=fadeRevoltsDue(x.n,k,now);if(!due||fadeRevolted(x.id,k).length>=due)continue;
    const ct=fadeNextCity(T,x);if(!ct)continue;let O={n0:ct.nm,f:x.id,fn:x.n.name};try{O=ppOrigin(ct,T);}catch(e){}
    const r=await fcAsk('revolt',{d:x.id,c:ct.c,nm:String(ct.nm||'').slice(0,30),n0:O.n0,f:O.f,fn:O.fn,pp:ppN(ct.population||0)});
    if(r&&r.ok){try{passForget();redrawMaps();}catch(e){}}return;
  }
}
/* the free cities' records keep a breakaway's kind, title and flag */
fcNorm=(f=>function(id,d){
  const x=f.apply(this,arguments);if(!x||!d)return x;
  if(d.k==='revolt')x.k='revolt';
  if(typeof d.ti==='string'&&d.ti.trim())x.ti=d.ti.trim().slice(0,30);
  if(d.fl&&typeof d.fl==='object'&&!Array.isArray(d.fl))try{x.fl=flagNorm(d.fl);}catch(e){}
  return x;
})(fcNorm);
connect=(f=>async function(){const r=await f.apply(this,arguments);try{fadeHoldConnect();}catch(e){}return r;})(connect);
tick=(f=>function(){const r=f.apply(this,arguments);try{if(S.mode==='world'){setTimeout(fadeTick,0);if(S.nation&&S.nation.fadeP)setTimeout(fadeBackDue,0);}}catch(e){}return r;})(tick);
/* the admins' holds on the clock, for this region */
function fadeHoldConnect(){
  if(!S.db||S.mode!=='world'&&!LOOK&&!(OBS&&S.obsOn))return;const reg=REG.id;if(FH.reg===reg&&FH.unsub)return;
  if(FH.unsub)try{FH.unsub();}catch(e){}FH.reg=reg;
  try{FH.unsub=S.db.collection('fadeHold').where('reg','==',reg).as('region.fadehold').onSnapshot(qs=>{const u={};for(const d of qs.docs){const v=d.data()||{};if(Number.isFinite(+v.u))u[d.id]=+v.u;}FH.u=u;FH.ready=true;try{passForget();}catch(e){}},()=>{FH.ready=true;});}catch(e){FH.ready=true;}
}

/* ── coming back before the long sleep ── */
/* the hexes this nation, as its record prev was, lost while it was away: of those whose turn had come (p), the ones that
   lapsed from it on the map (T.fade.lap) and the ones a neighbour took over. A hex it had lost before, which only its
   record still named, stays on the record: the nation that took or bought it holds it by that */
function fadeLost(prev,p){
  const due=p.cells.slice(0,p.k),me=myId(),was=S.nation;let T=null;
  try{S.nation=prev;T=territory();}catch(e){T=null;}finally{S.nation=was;}
  if(!T||!T.fade)return due;
  const took=(x,c)=>!!x&&!!x.n&&Array.isArray(x.n.conq)&&x.n.conq.some(e=>e&&e.c===c&&e.w==='~fade'&&e.d===me);
  return due.filter(c=>{const L=T.fade.lap.get(c);return L?L.id===me:T.owner[c]>=0&&took(T.list[T.owner[c]],c);});
}
/* the founder's first save after 25 days or more: what lapsed leaves the record (and the cities that broke away), the
   people who went with them are counted out, and the time is kept (n.fade) for the reclamation week and the page */
function fadeBack(n,prev,now){
  now=now||Date.now();const k=fadeClock(prev,now);if(!k||k.held||k.d<FADE.neglect||now>=k.dz)return;
  const cap=cellOf(prev.loc),p=cap>=0?fadePlan(prev,cap,now):null,lost=p?fadeLost(prev,p):[],L=new Set(lost);
  if(L.size){n.claims=(n.claims||[]).filter(e=>!(e&&L.has(e.c)));n.conq=(n.conq||[]).filter(e=>!e||e.n||!L.has(e.c));}
  const gone=fadeRevolted(myId(),k),g=new Set(gone.map(x=>x.c));
  if(g.size){n.cities=(Array.isArray(n.cities)?n.cities:[]).filter(x=>!(x&&g.has(x.c)));for(const key of ['prt','ppa','pbr'])if(n[key]&&typeof n[key]==='object'){const o={...n[key]};for(const c of g)delete o[c];n[key]=o;}}
  /* the wars, deals and alliance it had: they ended while it was silent */
  for(const id of Object.keys(n.wars||{})){const w=n.wars[id];if(w&&w.t)n.wh=(n.wh||[]).concat({w:id,a:w.t,b:Math.min(now,(n.peace&&n.peace[id]>w.t)?n.peace[id]:k.at(FADE.neglect))}).slice(-40);}
  n.wars={};n.peace={};delete n.pterm;n.deals=[];if(n.allyOf){n.allyOf='';n.alLeft=now;}
  let pp=0;const P=Math.max(0.1,+prev.pop||0.1);
  if(lost.length)pp+=P*FADE_PP*lost.length/Math.max(CORE_HEXES,(p?p.M:0)+CORE_HEXES);
  for(const x of gone)pp+=num0(x.pop);
  const cut=pp>0?ppLose(n,ppN(pp),now):0;
  n.fade=(Array.isArray(n.fade)?n.fade:[]).concat({a:Math.round(k.seen),b:now,z:p?Math.round(p.z):0,pd:p?p.pd:1,h:lost.slice(0,FADE_H),r:gone.length,p:ppN(cut),d:Math.floor(k.real)}).slice(-FADE_KEEP);
  n.log=Array.isArray(n.log)?n.log:[];n.log.unshift({t:now,k:'fadeback',a:String(Math.floor(k.real)),b:String(lost.length),fx:String(gone.length)});n.log=n.log.slice(0,60);
  FADE_UI.back={t:now};setTimeout(()=>{if(S.nation&&!OBS)go('fadeback');},600);
}
/* the first save after coming back marks when the nation had last been heard from (n.fadeP {a, b}); what it lost is
   worked out a moment later (fadeBackDue), once the server has said what broke away and whether an admin holds the clock */
commit=(f=>function(n){
  try{if(n&&!n.npc&&!n.fadeP&&!DORM.waking&&!OBS&&!PV&&S.mode==='world'&&S.nation&&n!==S.nation){const now=Date.now(),k=fadeClock(S.nation,now);
    if(k&&!k.held&&k.d>=FADE.neglect&&now<k.dz)n.fadeP={a:Math.round(dormLast(S.nation)),b:now};}}catch(e){console.warn('fade back',e);}
  return f.apply(this,arguments);
})(commit);
/* which of nation n's cities broke away, and an admin's hold of its clock, as the server has them this moment: {u, L}, or
   null while it is asked. The page's own lists will not do (31 December 2026): the first one it gets may be the copy this
   browser kept from before the nation went quiet, or an empty one when the server is slow to answer, and what was lost is
   worked out once, so a city that had broken away stayed on the record for good. Only a city on the record can break
   away, and never the capital (functions/free-cities.js revoltCity), so each is asked for by its own document */
const FADE_SRV={key:'',got:null,next:0,busy:false};
function fadeServer(n){
  const o=FADE_SRV,me=S.uid,reg=REG.id,key=me+':'+reg+':'+n.fadeP.b;if(o.key!==key)Object.assign(o,{key,got:null,next:0,busy:false});
  if(o.got)return o.got;if(o.busy||Date.now()<o.next)return null;o.busy=true;
  const cap=cellOf(n.loc),ids=(Array.isArray(n.cities)?n.cities:[]).filter(x=>x&&Number.isInteger(x.c)&&x.c!==cap).map(x=>reg+'_'+x.c),ask=p=>S.db.doc(p).server();
  Promise.resolve().then(()=>Promise.all([ask('fadeHold/'+me),...ids.map(id=>ask('freeCities/'+id))])).then(([h,...L])=>{
    if(o.key===key)o.got={u:h.exists&&+(h.data()||{}).u||0,L:L.map((d,i)=>d.exists?[ids[i],d.data()||{}]:null).filter(Boolean)};
  }).catch(()=>{if(o.key===key)o.next=Date.now()+3e4;}).then(()=>{if(o.key!==key)return;o.busy=false;if(o.got)fadeBackDue();});
  return null;
}
function fadeBackDue(){
  const n0=S.nation;if(!n0||!n0.fadeP||OBS||PV||S.mode!=='world'||FADE_UI.backing)return;
  if(S.db&&(!FH.ready||!FC.ready))return;
  const A=S.db?fadeServer(n0):null;if(S.db&&!A)return;
  FADE_UI.backing=true;
  try{if(A){if(A.u>0)FH.u[S.uid]=A.u;else delete FH.u[S.uid];for(const [id,d] of A.L)fcPut(id,d);}
    const P=n0.fadeP,prev={...n0,updatedAt:P.a};delete prev.fadeP;FADE_ID.set(prev,S.uid);
    const n=clone(n0);delete n.fadeP;fadeBack(n,prev,P.b);commit(n);}
  catch(e){console.warn('fade back',e);}finally{FADE_UI.backing=false;}
}
/* waking after the long sleep: the land it held is remembered, so claims made on it stay half price */
dormWake=(f=>function(){
  const n0=S.nation;let h=[];try{const cap=cellOf(n0&&n0.loc),seen=new Set();if(cap>=0)for(const e of (n0.claims||[]).concat((n0.conq||[]).filter(e=>e&&!e.n)))if(e&&!seen.has(e.c)&&e.c!==cap){seen.add(e.c);h.push(e.c);}}catch(e){h=[];}
  const ok=f.apply(this,arguments);
  try{if(ok&&S.nation&&h.length){const n=clone(S.nation),last=n.dorm&&n.dorm[n.dorm.length-1];n.fade=(Array.isArray(n.fade)?n.fade:[]).concat({a:last?last.a:Date.now(),b:Date.now(),z:last?last.a:0,pd:1,h:h.slice(0,FADE_H),r:0,p:0,s:1}).slice(-FADE_KEEP);commit(n);}}catch(e){}
  return ok;
})(dormWake);
NORM_HOOKS.push((n,d)=>{const P=d&&d.fadeP;if(P&&typeof P==='object'&&+P.a>0&&+P.b>=+P.a&&+P.b<=Date.now()+6e4)n.fadeP={a:Math.round(+P.a),b:Math.round(+P.b)};});
/* what a record keeps of its fades: when it went quiet (a) and came back (b), its lapsed hexes in order (h), from z at pd a day */
NORM_HOOKS.push((n,d)=>{
  if(!Array.isArray(d&&d.fade))return;const lim=Date.now()+6e4,out=[];
  for(const e of d.fade.slice(-FADE_KEEP*2)){if(!e||typeof e!=='object')continue;const a=+e.a,b=+e.b;if(!(a>0&&b>=a&&b<=lim))continue;
    const o={a:Math.round(a),b:Math.round(b),z:Math.max(0,Math.round(+e.z||0)),pd:clamp(Math.round(+e.pd||1),1,1e4),h:(Array.isArray(e.h)?e.h:[]).filter(c=>Number.isInteger(c)&&c>=0&&c<MAP.N).slice(0,FADE_H),r:clamp(Math.round(+e.r||0),0,99),p:Math.max(0,+e.p||0),d:clamp(Math.round(+e.d||0),0,1e4)};
    if(e.s===1)o.s=1;out.push(o);}
  if(out.length)n.fade=out.slice(-FADE_KEEP);
});
/* a war declared before a nation came back is not its war any more, as after a long sleep */
wakeFence=(f=>function(n){let t=f.apply(this,arguments);if(n&&Array.isArray(n.fade))for(const e of n.fade)if(e&&e.b>t)t=e.b;return t;})(wakeFence);

/* ── the page that says what happened ── */
/*@lazy-page pages*/
function fadeBackView(){
  const n=S.nation,e=n&&Array.isArray(n.fade)&&n.fade.length?n.fade[n.fade.length-1]:null;
  if(!e)return `<div class="empty"><p class="empty-h">Nothing to report</p><p>Your nation has not been away.</p></div>`;
  let T=null;try{T=territory();}catch(err){}const now=Date.now(),mi=T?T.byId[myId()]:undefined,days=e.d||Math.floor((e.b-e.a)/DAY);
  const by=new Map();let free=0,mine=0;
  if(T)for(const c of e.h){const o=T.owner[c];if(o<0){free++;continue;}if(o===mi){mine++;continue;}const id=T.list[o].id;by.set(id,(by.get(id)||0)+1);}
  const R=fadeReclaim(n,now),holders=[...by].sort((a,b)=>b[1]-a[1]);
  const land=e.h.length?`<p>${e.h.length===1?'One hex':e.h.length.toLocaleString('en-US')+' hexes'} of countryside went back to the wild while nobody was minding ${esc(n.name)}, outermost first.</p>
    <ul class="fade-list">${holders.slice(0,8).map(([id,k])=>`<li><b>${esc(nameOf(id))}</b> holds ${k===1?'one':k}.</li>`).join('')}${holders.length>8?`<li>${holders.length-8} more nations hold the rest.</li>`:''}${mine?`<li>You hold ${mine===1?'one':mine} again.</li>`:''}${free?`<li><b>${free===1?'One is':free+' are'} still free.</b>${R?` Until ${esc(awayWhen(R.until))} every second one you claim back costs nothing.`:''}</li>`:''}</ul>`
    :`<p>Your land held: nothing lapsed.</p>`;
  const cities=fadeRevolted(myId(),{base:e.a}).filter(x=>x.t<=e.b+DAY);
  const cs=cities.length?`<ul class="fade-list">${cities.map(x=>`<li><b>${esc((x.ti?x.ti+' ':'')+x.nm)}</b>: ${x.st==='free'?`a free city since ${esc(fmtDate(x.t))}. It remembers you kindly enough to talk: send envoys and it may come back.`:x.st==='annexed'?`it has joined ${esc(nameOf(x.by))}.`:'gone its own way.'}</li>`).join('')}</ul>`:`<p>Every city stayed loyal.</p>`;
  return `<header class="vh"><p class="eyebrow">While you were away</p><h1>Welcome back, ${esc(fullName(n))}</h1>
    <p>${days.toLocaleString('en-US')} ${days===1?'day':'days'} passed without a word from you. Your people, laws, cabinet and treasury are as you left them; the borders are not.</p></header>
    <div class="fade-back">
      <section class="card"><h2 class="h3">The land</h2>${land}<div class="row"><button class="btn ghost" data-act="fade-show">Show on the map</button></div></section>
      <section class="card"><h2 class="h3">The cities</h2>${cs}</section>
      <section class="card"><h2 class="h3">The people and the ties</h2><p>${e.p>=0.001?`${cpFmt(e.p)} people left with the land and the cities.`:'Hardly anyone left.'} Your wars ended quietly, your trade deals lapsed, and your alliances went on without you.</p></section>
    </div>`;
}
VIEWS_EXT.fadeback=()=>fadeBackView();
mainView=(f=>function(v,now){if(S.view==='fadeback')return extView('fadeback',now);return f.apply(this,arguments);})(mainView);
document.addEventListener('click',e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el)return;const a=el.dataset.act;
  if(a==='fade-show'){FADE_UI.show=true;go('map');setTimeout(redrawMaps,50);return;}
  if(a==='fade-take'){e.preventDefault();fadeTake(+el.dataset.c);return;}
  if(a==='fade-hide'){FADE_UI.show=false;redrawMaps();updateMapPanel();return;}
});
logLine=(f=>function(l,n){
  if(l&&l.k==='fadeback')return `${n&&n.name||'The nation'} was heard from again after ${l.a} days, having lost ${l.b==='0'?'no land':l.b==='1'?'a hex':l.b+' hexes'}${l.fx&&l.fx!=='0'?` and ${l.fx==='1'?'a city':l.fx+' cities'}`:''}.`;
  if(l&&l.k==='fadetk')return `${n&&n.name||'The nation'} took over a hex on ${l.fx||'the border'} from ${l.b||'a neglected nation'}.`;
  return f.apply(this,arguments);
})(logLine);
Object.assign(ST_LOG,{fadeback:['world','Back after {a} days'],fadetk:['world','Took over a hex from {b}']});

/* ── the ties that end at 25 days (FADE.neglect), and no new wars ── */
pairWar=(f=>function(a,b){
  const r=f.apply(this,arguments);if(!r||!r.war)return r;
  try{for(const id of [a,b]){if(NPC_SET.has(id))continue;const d=docOf(id);const k=d&&fadeClock(d);if(k&&!k.held&&k.d>=FADE.neglect){const t=k.at(FADE.neglect);if(t>r.since)return {war:false,peaceAt:t,truceUntil:t,fade:id};}}}catch(e){}
  return r;
})(pairWar);
/* each viewer's next save ends its own ties with a neglected nation */
COMMIT_HOOKS.push((n,old,now)=>{
  if(!n||n.npc||!n.name||S.mode==='local')return [];
  const out=[];
  for(const x of allNations()){
    if(x.npc||x.me)continue;const k=fadeClock(x.n,now);if(!k||k.held||k.d<FADE.neglect||now>=k.dz)continue;const id=x.id,nm=x.n.name,t=k.at(FADE.neglect);
    if(n.wars&&n.wars[id]){const w=n.wars[id];if(w&&w.t&&w.t<t){out.push(`The war with ${nm} has ended quietly: nobody there has given an order in ${FADE.neglect} days.`);
      if(!(n.wh||[]).some(h=>h.w===id&&h.a===w.t))n.wh=(n.wh||[]).concat({w:id,a:w.t,b:(n.peace&&n.peace[id]>w.t)?n.peace[id]:Math.min(now,t)}).slice(-40);
      n.wars={...n.wars};delete n.wars[id];if(n.peace&&n.peace[id]){n.peace={...n.peace};delete n.peace[id];}}}
    if(Array.isArray(n.deals)&&n.deals.some(d=>d&&d.w===id)){n.deals=n.deals.filter(d=>!(d&&d.w===id));out.push(`Your trade deal with ${nm} has lapsed: its customs house has stopped answering.`);}
    if(n.allyOf===id){n.allyOf='';n.alLeft=now;out.push(`${nm}, which led your alliance, has gone quiet, and the alliance with it.`);}
  }
  return out;
});
declareWar=(f=>function(id){
  try{const x=findNation(id);if(x&&!x.npc&&!x.me){const k=fadeClock(x.n);if(k&&!k.held&&k.d>=FADE.neglect&&Date.now()<k.dz){toast(`${x.n.name} has not been heard from in ${Math.floor(k.real)} days. There is nobody there to fight: its land is coming free on its own, and the hexes beside yours can be taken over without a war.`);return;}}}catch(e){}
  return f.apply(this,arguments);
})(declareWar);

/* ── on the map ── */
function fadeMix(a,b,w){const p=s=>{const m=/^#([0-9a-f]{6})$/i.exec(String(s||''));return m?parseInt(m[1],16):null;},x=p(a),y=p(b);if(x==null||y==null)return null;
  const ch=(v,s)=>(v>>s)&255,mix=s=>Math.round(ch(x,s)*(1-w)+ch(y,s)*w);return '#'+((mix(16)<<16)|(mix(8)<<8)|mix(0)).toString(16).padStart(6,'0');}
const FADE_W={quiet:0.22,neglect:0.42,unrest:0.58};
MAP_TERR_COL.push((T,o,kind)=>{const x=T.list[o];if(!x||x.npc||x.hid||kind==='atlas')return null;const w=FADE_W[fadeStage(x.n)];return w?fadeMix(x.col,'#a39f95',w):null;});
/* no man's land: the lapsed hexes nobody has claimed, hatched; those still the neighbours' first pick more densely */
MAP_LAYERS.push({stage:'land',kinds:['main','visit'],draw:M=>{
  const T=M.T;if(!T||!T.fade||!T.fade.lap.size)return;const g=M.g,now=Date.now(),cells=[],dibs=[];
  for(const [c,L] of T.fade.lap){if(T.owner[c]!==-1)continue;if(MAP.cx[c]<M.x0-HEX_W||MAP.cx[c]>M.x1+HEX_W||MAP.cy[c]<M.y0-HEX_W||MAP.cy[c]>M.y1+HEX_W)continue;(now-L.t<FADE.dibs*DAY?dibs:cells).push(c);}
  const hatch=(L,gap,color,alpha)=>{if(!L.length)return;g.save();g.beginPath();for(const c of L)hexPath(g,c,HEX_R-0.4);g.clip();g.globalAlpha=alpha;g.strokeStyle=color;g.lineWidth=1.1/M.s;g.beginPath();
    const x0=M.x0-20,x1=M.x1+20,y0=M.y0-20,y1=M.y1+20;for(let s=x0-(y1-y0);s<x1;s+=gap){g.moveTo(s,y1);g.lineTo(s+(y1-y0),y0);}g.stroke();g.restore();};
  hatch(cells,4.2,M.col.ink,0.34);hatch(dibs,2.8,M.col.stamp,0.5);
}});
/* what came back to you: your lapsed hexes still free, outlined (from the "While you were away" page, or while the
   reclamation week lasts and the map is in plan mode) */
MAP_LAYERS.push({stage:'over',kinds:['main'],draw:M=>{
  const R=fadeReclaim(S.nation);if(!R||!(FADE_UI.show||S.mpMode==='plan'))return;const T=M.T,g=M.g;
  g.strokeStyle=M.col.accent;g.lineWidth=2/M.s;g.setLineDash([2/M.s,2.5/M.s]);g.beginPath();for(const c of R.set)if(T.owner[c]===-1)hexPath(g,c,HEX_R-1.2);g.stroke();g.setLineDash([]);
}});
/* "last seen" under the names of fading nations */
MAP_LAYERS.push({stage:'top',kinds:['main','visit'],draw:M=>{
  const T=M.T,hw=M.s*HEX_W;if(!T||hw<5||hw>60)return;const g=M.g,now=Date.now();
  for(let o=0;o<T.list.length;o++){const x=T.list[o];if(x.npc||x.hid||!T.count[o])continue;const st=fadeStage(x.n,now);if(st==='active'||st==='dormant')continue;
    const k=fadeClock(x.n,now),[px,py]=M.scr(T.label[o]);if(M.off(px,py))continue;
    g.font=`italic 600 ${clamp(9+hw*0.04,9.5,11.5).toFixed(1)}px ${MAP_FONT}`;g.textAlign='center';g.textBaseline='alphabetic';
    mfxLabel(g,`${FADE_ST[st]} · last seen ${Math.floor(k.real)} days ago`,px,py+22,M.col,2.2);}
}});
MAP_TIP.push(ctx=>{
  if(ctx.cell==null||S.mode!=='world')return null;let T;try{T=territory();}catch(e){return null;}const c=ctx.cell,o=T.owner[c];
  if(o<0){const id=fadeNmlOf(T,c);return id?`No man’s land: ${nameOf(id)} let it go.`:null;}
  const x=T.list[o];if(!x||x.npc||x.hid)return null;const st=fadeStage(x.n);if(st==='active'||st==='dormant')return null;
  return `${FADE_ST[st]}: last seen ${Math.floor(fadeClock(x.n).real)} days ago.`;
});
/* the side panel: a fading nation's hex, or no man's land */
MAP_PANEL.push(ctx=>{
  const c=ctx.cell;if(c==null||S.mode!=='world')return '';let T;try{T=territory();}catch(e){return '';}const now=Date.now(),o=T.owner[c];
  const msg=FADE_UI.msg?`<p class="hint" role="status">${esc(FADE_UI.msg)}</p>`:'';
  if(o<0){
    const L=T.fade&&T.fade.lap.get(c);
    if(!L){const R=fadeReclaim(S.nation,now);return R&&R.set.has(c)?`<div class="fade-mp"><p class="eyebrow">Your land, back for the taking</p><p class="hint">It lapsed while you were away. Until ${esc(awayWhen(R.until))} every second hex of it you claim back costs nothing.</p></div>`:'';}
    const nm=nameOf(L.id),dibs=now-L.t<FADE.dibs*DAY,mine=fadeDibs(T,c,now);
    return `<div class="fade-mp"><p class="eyebrow">No man’s land</p><p class="hint">${esc(nm)} let this hex go on ${esc(fmtDate(L.t))}. ${dibs?(mine?`Its neighbours have the first pick until ${esc(awayWhen(L.t+FADE.dibs*DAY))}; then anyone may claim it.`:`As its neighbour you have the first pick until ${esc(awayWhen(L.t+FADE.dibs*DAY))}.`):'Anyone may claim it.'} Every second hex of no man’s land you claim costs nothing, and some of the people who lived on it come with it.</p></div>`;
  }
  const x=T.list[o];if(!x||x.npc||x.hid||x.me)return '';const k=fadeClock(x.n,now),st=fadeStage(x.n,now);if(st==='active'||st==='dormant')return '';
  const p=fadePlan(x.n,x.cap,now),rows=[`<div><dt>Last seen</dt><dd>${Math.floor(k.real)} days ago</dd></div>`];
  if(st==='quiet')rows.push(`<div><dt>Neglected from</dt><dd>${esc(fmtDate(k.at(FADE.neglect)))}</dd></div>`);
  if(p){rows.push(`<div><dt>Land lapsed</dt><dd>${p.k} of ${p.M} hexes</dd></div>`);if(p.next)rows.push(`<div><dt>Next lapses</dt><dd>${esc(awayWhen(p.next))}</dd></div>`);}
  const ra=fadeRevoltAt(x.n,k),gone=fadeRevolted(x.id,k).length;if(st!=='quiet')rows.push(`<div><dt>Cities broken away</dt><dd>${gone}${now<ra?` (unrest from ${esc(fmtDate(ra))})`:''}</dd></div>`);
  rows.push(`<div><dt>Sleeps from</dt><dd>${esc(fmtDate(k.dz))}</dd></div>`);
  let act='';
  if(!OBS&&S.nation&&st!=='quiet'){const why=fadeTakeWhy(T,c,now);act=`<div class="row" style="margin-top:8px"><button class="btn ghost sm" data-act="fade-take" data-c="${c}"${why||FADE_UI.busy?' disabled':''}>${FADE_UI.busy?'Asking the referee…':'Take over this hex (1 land credit)'}</button></div>${why?`<p class="hint">${esc(why)}</p>`:''}`;}
  return `<div class="fade-mp"><p class="eyebrow">${esc(FADE_ST[st])} nation</p><p class="hint">${st==='quiet'?`${esc(x.n.name)} has gone quiet. Its coasts are open to peaceful landings.`:`Nobody has given an order in ${esc(x.n.name)} for ${Math.floor(k.real)} days. Its outer land lapses a little every day, and hexes beside your land can be taken over without a war.`}</p><dl class="mp-dl">${rows.join('')}</dl>${act}${msg}</div>`;
});

/* ── the Land office, on the Region page ── */
function fadeOfficeCard(all,now){
  let T;try{T=territory();}catch(e){return '';}const open=fadeOpen(T),mi=T.byId[myId()],rows=[];
  for(const x of T.list){if(x.npc||x.hid||x.me)continue;const st=fadeStage(x.n,now);if(st==='active'||st==='dormant')continue;
    const k=fadeClock(x.n,now),p=fadePlan(x.n,x.cap,now),free=(open.get(x.id)||[]).length,nb=mi!==undefined&&fadeNbrs(T,x.id).has(mi);
    rows.push({x,st,k,p,free,nb});}
  if(!rows.length)return '';rows.sort((a,b)=>b.k.real-a.k.real);
  return `<section class="rgn-card fade-office" aria-labelledby="fade-office-h"><p class="eyebrow">Land office</p><h2 class="h3" id="fade-office-h">${rows.length===1?'One nation is fading':rows.length+' nations are fading'}</h2><p class="hint">Nations nobody has played for a while. After ${FADE.neglect} days their outer land lapses, a little every day: neighbours have the first pick for ${FADE.dibs} days, and every second hex costs nothing.</p>
    <ul class="fade-rows">${rows.slice(0,8).map(r=>`<li><span class="fade-rn"><button class="linkish" data-act="visit" data-id="${esc(r.x.id)}">${esc(r.x.n.name)}</button><span class="chip fade-${r.st}">${esc(FADE_ST[r.st])}</span>${r.nb?'<span class="chip">Neighbour</span>':''}</span>
      <span class="hint">Last seen ${Math.floor(r.k.real)} days ago${r.p?` · ${r.free} ${r.free===1?'hex':'hexes'} free now${r.p.next?` · more from ${esc(awayWhen(r.p.next))}`:''}`:` · lapses from ${esc(fmtDate(r.k.at(FADE.neglect)))}`}</span>
      <button class="btn ghost small-btn" data-act="map-open" data-id="${esc(r.x.id)}">Show on the map</button></li>`).join('')}</ul></section>`;
}
rgnOverview=(f=>function(all,now){const h=f.apply(this,arguments);try{const c=fadeOfficeCard(all,now||Date.now());if(c&&typeof h==='string'){const at=h.lastIndexOf('</div>');return at>0?h.slice(0,at)+c+h.slice(at):h+c;}}catch(e){}return h;})(rgnOverview);
/* a fading nation's own page says so */
hnLine=(f=>function(x,now){
  const h=f.apply(this,arguments);try{if(!x||x.me||x.npc)return h;now=now||Date.now();const st=fadeStage(x.n,now);if(st==='active'||st==='dormant')return h;const k=fadeClock(x.n,now);
    return `<p class="fade-note"><span class="chip fade-${st}">${esc(FADE_ST[st])}</span> Last heard from ${Math.floor(k.real)} days ago.${st==='quiet'?' Its coasts take peaceful landings.':' Its outer land is lapsing, and hexes beside yours can be taken over without a war.'}</p>`+h;}catch(e){return h;}
})(hnLine);
/* the Nation page's long sleeps list the shorter absences too */
NATION_SECTIONS.push(nvTag('people',x=>{
  const n=x&&x.n,L=Array.isArray(n&&n.fade)?n.fade.filter(e=>!e.s):[];if(!L.length)return '';
  return `<section class="section dorm-past"><h2 class="h2">Times away</h2><ul class="haps">${L.slice().reverse().map(e=>`<li><span class="hap-t">${esc(fmtDate(e.b))}</span><span>Back after ${(e.d||Math.floor((e.b-e.a)/DAY)).toLocaleString('en-US')} days, having lost ${e.h.length===1?'a hex':e.h.length+' hexes'}${e.r?` and ${e.r===1?'a city':e.r+' cities'}`:''}.${x.me?` <button class="linkish" data-act="go" data-v="fadeback">What happened</button>`:''}</span></li>`).join('')}</ul></section>`;
}));

/* ── the bell, the happenings and the Daily Dispatch ── */
NOTIF_SOURCES.push((n,now)=>{
  if(!n||n.npc||S.mode!=='world')return [];let T;try{T=territory();}catch(e){return [];}const mi=T.byId[myId()];if(mi===undefined)return [];
  const out=[],since=Math.max(now-14*DAY,n.founded||0,n.mvAt||0);
  for(const x of T.list){if(x.npc||x.hid||x.me)continue;const k=fadeClock(x.n,now);if(!k||k.held)continue;const t=k.at(FADE.neglect);if(t<since||t>now||now>=k.dz)continue;if(!fadeNbrs(T,x.id).has(mi))continue;
    out.push({t,k:'land',kl:'Land office',go:'map',txt:`${x.n.name} has not been heard from in ${FADE.neglect} days. Its outer land has started to lapse: as its neighbour you have the first pick of each hex for ${FADE.dibs} days, and the hexes beside yours can be taken over without a war.`});}
  for(const d of fadeRevoltDocs()){if(d.t<since||d.t>now)continue;let near=Infinity;try{near=fcNear(T,d.c);}catch(e){}if(near>PP_NEAR)continue;
    out.push({t:d.t,k:'land',kl:'Foreign office',go:'map',txt:`${d.ti?d.ti+' ':''}${d.nm} has broken away from ${d.fn||nameOf(d.from)}, whose government has not been heard from in months. It is a free city now: envoys may win it over.`});}
  return out;
});
function fadeRevoltDocs(){const out=[];try{for(const x of FC.docs.values())if(x.k==='revolt')out.push(x);}catch(e){}return out;}
HAP_SOURCES.push((x,now)=>{
  const out=[];for(const d of fadeRevoltDocs())if(d.from===x.id&&d.t<=now)out.push({t:d.t,txt:`${esc((d.ti?d.ti+' ':'')+d.nm)} broke away from ${nationLink(x.id,x.n.name,x.me)} and is a free city.`});
  for(const l of x.n.log||[])if(l.k==='fadetk'&&l.t<=now)out.push({t:l.t,txt:`${nationLink(x.id,x.n.name,x.me)} took over a hex on ${esc(l.fx||'the border')} from ${esc(l.b||'a neglected nation')}, without a shot fired.`});
  return out;
});
const FADE_DSP_N=[nm=>`Fences sag in ${nm} as nobody signs anything`,nm=>`${nm} stops answering its post`,nm=>`Grass grows on the border posts of ${nm}`],
  FADE_DSP_P=[(p,nm)=>`${p} stops paying taxes to ${nm}`,(p,nm)=>`Nobody in ${p} remembers who governs from ${nm}`,(p,nm)=>`${p} drifts away from ${nm}`],
  FADE_DSP_R=[(t,nm)=>`${t} declared: a city tires of waiting for ${nm}`,(t,nm)=>`Bunting and a new flag: ${t} leaves ${nm}`,(t,nm)=>`${t} is born as ${nm} sleeps on`];
DISPATCH_SOURCES.push(ctx=>{
  if(!ctx||(ctx.reg&&ctx.reg!==REG.id)||S.mode!=='world')return [];const out=[],inW=t=>t>=ctx.from&&t<ctx.to;
  for(const x of allNations()){if(x.npc)continue;const k=fadeClock(x.n,ctx.to);if(!k||k.held)continue;const nm=x.n.name,t=k.at(FADE.neglect);
    if(inW(t)&&t<k.dz)out.push({t,sec:'society',h:FADE_DSP_N[hash(x.id+':fade:'+t)%FADE_DSP_N.length](nm),b:`${nm} has not been heard from in ${FADE.neglect} days. Its outer land has begun to lapse, a little every day, and the neighbours have been seen measuring.`,who:[x.id],w:4,k:'fade:n:'+x.id+':'+t});
    const p=fadePlan(x.n,cellOf(x.n.loc),ctx.to);if(!p||!p.pv.size)continue;const seen=new Set();
    for(let j=0;j<p.k;j++){const q=p.pv.get(p.cells[j]);if(!q||seen.has(q.id))continue;seen.add(q.id);const at=p.at(j);if(!inW(at))continue;
      out.push({t:at,sec:'politics',h:FADE_DSP_P[hash(x.id+':'+q.id)%FADE_DSP_P.length](q.nm||'A province',nm),b:`With no word from its government for ${Math.floor((at-k.seen)/DAY)} days, ${q.nm||'a province'} has begun to go its own way, starting with its farthest hexes.`,who:[x.id],w:4,k:'fade:p:'+x.id+':'+q.id+':'+Math.floor(k.base/DAY)});}
  }
  for(const d of fadeRevoltDocs()){if(!inW(d.t))continue;const nm=d.fn||nameOf(d.from),ti=(d.ti?d.ti+' ':'')+d.nm;
    out.push({t:d.t,sec:'world',h:FADE_DSP_R[hash(d.id)%FADE_DSP_R.length](ti,nm),b:`${d.nm} has declared itself the ${ti}, its people tired of waiting for a government that stopped writing. ${nm} could not be reached for comment.`,who:[d.from].filter(Boolean),w:6,k:'fade:r:'+d.id});}
  return out;
});
HELP_EXT.push({k:'fading',t:'Fading nations',body:()=>`<p>A nation nobody plays fades in stages. The clock runs from its founder’s last visit, and a holiday stops it.</p>
  <ul><li><b>Quiet</b>, after ${FADE.quiet} days: its coasts take peaceful landings.</li>
  <li><b>Neglected</b>, after ${FADE.neglect} days: its outer land lapses a little every day, its farthest province first. A lapsed hex is no man’s land: for ${FADE.dibs} days only the nations whose land touches the fading nation may claim it, then anyone. Every second hex of no man’s land you claim costs nothing, and some of the people who lived there come with it. A hex it still holds, beside your land, can be taken over without a war for a land credit, within the daily limit. Its wars end, its trade deals lapse, it leaves its alliances, and nobody may declare war on it.</li>
  <li><b>Unrest</b>, after ${FADE.unrest} days (up to ${FADE.shift} days later for a happy nation with civil rights, or sooner for a harsh one): a city breaks away every ${FADE.revoltGap} days, the smallest first, and becomes a free city with a name and flag of its own. The capital never does.</li>
  <li><b>Dormant</b>, after ${FADE.dormant} days (${FADE.driveBy} for a nation played on fewer than ${FADE.played} days): it leaves the map, and its cities with it. Its land is open to anyone.</li></ul>
  <p>A founder who comes back before then keeps everything that has not lapsed, and finds a page saying what happened. For ${FADE.reclaim} days every second hex of its own lapsed land it claims back costs nothing, and its old cities remember it kindly. Founders who take letters by post are written to at ${list(FADE.warn.map(String))} days.</p>`});

/* ── Admin portal › Fading nations: every region's, and a hold on the clock ── */
ADM_ICONS['admin-fading']=NAV_SVG('<path d="M10 3.5v6.5l3.6 2.2"/><circle cx="10" cy="10" r="7"/><path d="M3 17l2-2M17 17l-2-2" opacity=".6"/>');
async function fadeAdmLoad(){
  if(FADE_UI.admBusy)return;FADE_UI.admBusy=true;FADE_UI.admErr='';if(S.view==='admin-fading')render();
  try{FADE_UI.adm=await adminRequest({op:'fading'});}catch(e){FADE_UI.admErr=e.message||'The list could not be fetched.';}
  FADE_UI.admBusy=false;if(S.view==='admin-fading')render();
}
function fadeAdmView(){
  const D=FADE_UI.adm,now=Date.now();if(!D&&!FADE_UI.admBusy&&!FADE_UI.admErr)setTimeout(fadeAdmLoad,0);
  const head=`<p class="eyebrow">Admin portal</p><h1 class="display">Fading nations</h1>
    <p class="lede">Nations whose founders have not saved for ${FADE.warn[0]} days or more, oldest first: Quiet after ${FADE.quiet} days, Neglected after ${FADE.neglect} (land lapses), Unrest after about ${FADE.unrest} (cities break away), Dormant after ${FADE.dormant}. A hold stops the clock until the day you choose, for a founder who wrote in (in hospital, say): the nation counts as seen until then.</p>`;
  const rows=D?D.rows:[];
  /* moderators and ambassadors read the list, to reach out to a founder; the hold is an admin's (18 Dec 2026) */
  const act=r=>{if(portalRole()!=='admin')return '';if(FADE_UI.admAsk!==r.uid)return `${r.hold>now?`<button type="button" class="btn ghost small" data-act="fadm-free" data-id="${esc(r.uid)}">Release</button>`:''}<button type="button" class="btn ghost small" data-act="fadm-ask" data-id="${esc(r.uid)}">${r.hold>now?'Change hold…':'Hold the clock…'}</button>`;
    return `<div class="adm-ask"><label class="admh-lbl" for="fadm-days">Hold for</label><select class="input" id="fadm-days">${[7,14,30,60,90].map(d=>`<option value="${d}"${d===FADE_UI.admDays?' selected':''}>${d} days</option>`).join('')}</select>
      <label class="admh-lbl" for="fadm-note">Why, for the audit log</label><input class="input" id="fadm-note" maxlength="300" value="${esc(FADE_UI.admNote)}" placeholder="e.g. The founder wrote in: in hospital until January" autocomplete="off">
      <div class="row"><button type="button" class="btn small" data-act="fadm-yes" data-id="${esc(r.uid)}">Hold ${esc(r.name||'it')}</button><button type="button" class="btn ghost small" data-act="fadm-no">Cancel</button></div></div>`;};
  const body=FADE_UI.admErr?`<p class="err" role="alert">${esc(FADE_UI.admErr)}</p>`:!D?'<p class="hint">Fetching the list…</p>':!rows.length?'<p class="hint" data-none="flag">No nation has gone unplayed that long.</p>'
    :`<div class="tbl-wrap"><table class="tbl fadm-t"><thead><tr><th>Nation</th><th>Region</th><th>Last save</th><th>Stage</th><th>Sleeps from</th><th>Hold</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${rows.map(r=>`<tr>
      <td><b>${esc(r.name||'Unnamed')}</b>${r.drive?'<br><span class="hint">Played on fewer than 3 days</span>':''}</td><td>${esc(regName(r.reg))}</td><td>${esc(adminTime(r.t))}<br><span class="hint">${Math.floor(r.real)} days</span></td>
      <td><span class="chip fade-${esc(r.stage)}">${esc(FADE_ST[r.stage]||r.stage)}</span></td><td>${esc(fmtDate(r.dz))}</td><td>${r.hold>now?esc('Until '+fmtDate(r.hold)):'—'}</td>
      <td>${act(r)} <button type="button" class="linkish small" data-act="admin-inspect" data-id="${esc(r.uid)}">Inspect</button></td></tr>`).join('')}</tbody></table></div>`;
  return admShell('admin-fading',head+body);
}
document.addEventListener('click',async e=>{
  const el=e.target.closest&&e.target.closest('[data-act]');if(!el||!portalOk('admin-fading'))return;const a=el.dataset.act,id=el.dataset.id||'';if(!/^fadm-/.test(a))return;
  if(a==='fadm-reload'){fadeAdmLoad();return;}
  if(portalRole()!=='admin')return;
  if(a==='fadm-ask'){FADE_UI.admAsk=id;FADE_UI.admNote='';render();const f=document.getElementById('fadm-note');if(f)f.focus();return;}
  if(a==='fadm-no'){FADE_UI.admAsk='';render();return;}
  if(a==='fadm-yes'||a==='fadm-free'){const r=FADE_UI.adm&&FADE_UI.adm.rows.find(x=>x.uid===id),days=a==='fadm-yes'?FADE_UI.admDays:0;
    try{await adminRequest({op:'fadeHold',uid:id,days,reason:(FADE_UI.admNote||'').trim()||(days?'Clock held by an admin':'Hold released')});FADE_UI.admAsk='';toast(days?`${r&&r.name||'The nation'} counts as seen for ${days} days.`:`The hold on ${r&&r.name||'the nation'} is released.`);fadeAdmLoad();}
    catch(err){toast(err.message||'That did not work.');}}
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='fadm-note')FADE_UI.admNote=e.target.value.slice(0,300);});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='fadm-days')FADE_UI.admDays=clamp(+e.target.value||14,1,365);});
ADM_VIEWS.push('admin-fading');
shell=(f=>function(){if(S.view==='admin-fading'&&portalOk('admin-fading'))return fadeAdmView();return f.apply(this,arguments);})(shell);
go=(f=>function(v){if(v==='admin-fading'&&S.view!=='admin-fading')Object.assign(FADE_UI,{adm:null,admErr:'',admAsk:''});return f.apply(this,arguments);})(go);
if(typeof window.EDICTUM_PROBE==='function')try{window.EDICTUM_PROBE.FADE=()=>({FADE,FH,fadeClock,fadeStage,fadePlan,fadeOrder,fadeDibs,fadeNbrs,fadeNmlFor,fadeLpOk,fadeHalfOf,fadeTakeWhy,fadeRevoltsDue,fadeShift,fadeNextCity,fadeBack,fadeBackDue,fadeReclaim,fadeTick,fadeTake,tickNow:()=>{fadeTickAt=0;return fadeTick();},fc:()=>[...FC.docs.values()],fcReady:()=>FC.ready,hexDist,writeClaims:(...a)=>writeClaims(...a),landCredits:n=>landCredits(n),declareWar:id=>declareWar(id),commit:n=>commit(n),dormSince,isDormant,dozeAt,UI:FADE_UI});}catch(e){}


/* ───────── the wealth staircase: how a nation's income is shared, under the national fingerprint (18 December 2026) ─────────
   Incomes follow a lognormal spread whose Gini is the nation's (giniOf and incBand, 0130-war-front.js), so its Lorenz
   curve is exact: L(p) = Φ(Φ⁻¹(p) − σ) with σ = √2·Φ⁻¹((G+1)/2). The card draws each fifth of earners as one step: a
   fifth of the people wide, and rising by that fifth's share of all income, so the steps climb along the nation's
   curve, and the tinted gap between them and the diagonal (perfect equality, where every step rises 20%) is the
   inequality. The grey band holds the middle half of the region's nations: the curves at its 25th and 75th percentile
   Gini. Curves of one σ-family never cross, so every nation in that half lies inside it. The five fifths beside the
   chart are its table. Hidden, like the rest of the economy, while another nation's economy is classified. */
const STAIR_FIFTHS=['Poorest fifth','Second fifth','Middle fifth','Fourth fifth','Richest fifth'];
const STAIR_P=Array.from({length:61},(_,i)=>i/60);
let STAIR_Z=null;
const stairSig=s=>Math.SQRT2*nInv((giniOf(s)+1)/2);
/* the curve at the sampled points, from a σ */
function stairCurve(sig){if(!STAIR_Z)STAIR_Z=STAIR_P.map(p=>p<=0||p>=1?0:nInv(p));return STAIR_P.map((p,i)=>p<=0?0:p>=1?1:nCdf(STAIR_Z[i]-sig));}
/* each fifth's share of all income, 0 to 1 */
function stairShares(s){return [0,1,2,3,4].map(k=>incBand(s,k/5,(k+1)/5)/5);}
/* the region's Gini spread: the middle half, and where this nation stands among the others */
function stairRegion(id,g){
  const o=allNations().filter(x=>x&&x.id!==id&&x.n&&x.n.s).map(x=>giniOf(x.n.s)).sort((a,b)=>a-b),all=o.concat([g]).sort((a,b)=>a-b);
  const q=f=>{const i=(all.length-1)*f,a=Math.floor(i),b=Math.ceil(i);return all[a]+(all[b]-all[a])*(i-a);};
  return {lo:q(0.25),hi:q(0.75),others:o.length,lessEqual:o.filter(v=>v>g+1e-9).length,moreEqual:o.filter(v=>v<g-1e-9).length};
}
const stairPct=v=>{const p=v*100;return (p<10?p.toFixed(1):Math.round(p).toString())+'%';};
/* the first view of a nation's staircase this session builds it step by step; a redraw during that carries on */
const STAIR_AT=new Map();
function stairSVG(x,sh,sig,R,anim,inc,cur){
  const S=250,L0=44,T0=14,W=L0+S+14,H=T0+S+44,X=p=>L0+p*S,Y=v=>T0+S-v*S,f=v=>v.toFixed(1);
  const mine=stairCurve(sig),cum=[0];sh.forEach((v,k)=>cum.push(Math.min(1,cum[k]+v)));cum[5]=1;
  const line=(c,back)=>(back?STAIR_P.map((p,i)=>[p,c[i]]).reverse():STAIR_P.map((p,i)=>[p,c[i]])).map(([p,v],i)=>(i?'L':'M')+f(X(p))+' '+f(Y(v))).join('');
  let s=`<rect class="wst-pl" x="${L0}" y="${T0}" width="${S}" height="${S}"/>`;
  s+=`<path class="wst-gr" d="${[0.2,0.4,0.6,0.8].map(p=>`M${f(X(p))} ${T0}V${T0+S}`).join('')}${[0.25,0.5,0.75].map(v=>`M${L0} ${f(Y(v))}H${L0+S}`).join('')}"/>`;
  if(R&&R.others>=3)s+=`<path class="wst-band" d="${line(stairCurve(Math.SQRT2*nInv((R.lo+1)/2)))}${line(stairCurve(Math.SQRT2*nInv((R.hi+1)/2)),true).replace(/^M/,'L')}Z"/>`;
  s+=`<path class="wst-gap" d="M${X(0)} ${Y(0)}L${X(1)} ${Y(1)}${line(mine,true).replace(/^M/,'L')}Z"/>`;
  s+=`<path class="wst-eq" d="M${X(0)} ${Y(0)}L${X(1)} ${Y(1)}"/>`;
  {const p=0.5,a=X(p)-5,b=Y(p)-5;s+=`<text class="wst-eqt" x="${f(a)}" y="${f(b)}" transform="rotate(-45 ${f(a)} ${f(b)})" text-anchor="middle">Perfect equality</text>`;}
  s+=`<path class="wst-cv" d="${line(mine)}"/>`;
  /* each step stands on a faint column, what the poorer fifths earn before it, so the steps read as one staircase */
  s+=`<g class="wst-steps">${sh.map((v,k)=>{const x0=X(k/5)+1.5,x1=X((k+1)/5)-1.5,y1=Y(cum[k]),y0=Math.min(Y(cum[k+1]),y1-2),w=f(x1-x0);
    return (k&&Y(0)-y1>1?`<rect class="wst-base" data-wst-k="${k}" x="${f(x0)}" y="${f(y1+1)}" width="${w}" height="${f(Y(0)-y1-1)}" style="--k:${k}"/>`:'')
      +`<rect class="wst-b" data-wst-k="${k}" x="${f(x0)}" y="${f(y0)}" width="${w}" height="${f(y1-y0)}" rx="2.5" style="--k:${k}"/>`;}).join('')}</g>`;
  /* the poorest and the richest step carry their share (the richest inside its step, clear of the diagonal); the table holds the rest */
  s+=`<text class="wst-vl" x="${f((X(0)+X(0.2))/2)}" y="${f(Y(cum[1])-6)}" text-anchor="middle">${stairPct(sh[0])}</text>`;
  s+=Y(cum[4])-Y(1)>=24?`<text class="wst-vl wst-vl-in" x="${f((X(0.8)+X(1))/2)}" y="${f(Y(1)+16)}" text-anchor="middle">${stairPct(sh[4])}</text>`
    :`<text class="wst-vl" x="${f((X(0.8)+X(1))/2)}" y="${f(Y(1)-5)}" text-anchor="middle">${stairPct(sh[4])}</text>`;
  s+=`<g class="wst-ax"><text x="${L0-6}" y="${f(Y(0)+3.5)}" text-anchor="end">0</text><text x="${L0-6}" y="${f(Y(0.5)+3.5)}" text-anchor="end">50%</text><text x="${L0-6}" y="${f(Y(1)+3.5)}" text-anchor="end">100%</text>
    <text x="${X(0)}" y="${T0+S+15}" text-anchor="start">Poorest</text><text x="${X(1)}" y="${T0+S+15}" text-anchor="end">Richest</text>
    <text class="wst-axt" x="${f(X(0.5))}" y="${T0+S+34}" text-anchor="middle">People, from the poorest to the richest</text>
    <text class="wst-axt" x="0" y="0" transform="translate(12 ${f(Y(0.5))}) rotate(-90)" text-anchor="middle">Share of all income</text></g>`;
  s+=`<g class="wst-hits">${sh.map((v,k)=>{const t=`${STAIR_FIFTHS[k]}: ${stairPct(v)} of all income`+(inc!=null?`, an average of ${fmt0(inc*v*5)} ${cur}`:'');return `<rect class="wst-hit" data-wst-k="${k}" x="${f(X(k/5))}" y="${T0}" width="${f(S/5)}" height="${S}" data-tip="${esc(t)}" role="img" aria-label="${esc(t)}" tabindex="0"/>`;}).join('')}</g>`;
  return `<svg class="wst${anim?' wst-in':''}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="group" aria-label="${esc(`Wealth staircase of ${x.n.name}: each fifth of the people as one step, rising by its share of all income`)}"${anim?` style="--el:${anim}ms"`:''}>${s}</svg>`;
}
function stairCard(x,A){
  const n=x&&x.n;if(!n||!n.s)return '';
  if(!x.me&&clsHide(x,'eco',Date.now()))return '';
  const g=giniOf(n.s),sig=stairSig(n.s),sh=stairShares(n.s),R=stairRegion(x.id,g),ratio=sh[4]/Math.max(1e-6,sh[0]);
  const now=Date.now(),t0=STAIR_AT.get(x.id);if(t0===undefined)STAIR_AT.set(x.id,now);
  const el=t0===undefined?0:now-t0,anim=el<1100&&!fpRM()?String(-el):'';
  const cur=plural(n.currency),inc=A&&isFinite(A.income0)?A.income0:null;
  const rows=sh.map((v,k)=>`<li data-wst-k="${k}"><span>${STAIR_FIFTHS[k]}</span>${inc!=null?`<span class="wst-inc">${fmt0(inc*v*5)} ${esc(cur)}</span>`:''}<b>${stairPct(v)}</b></li>`).join('');
  const rd=ratio>=1.05?`The richest fifth earns <b>${ratio>=10?fmt0(ratio):ratio.toFixed(1)}</b> times as much as the poorest fifth.`:`The richest fifth and the poorest earn about the same.`;
  let cmp='';
  if(R.others>=3){const lp=Math.round(R.lessEqual/R.others*100),mp=Math.round(R.moreEqual/R.others*100);
    cmp=lp>=mp?`<p class="wst-cmp">More equal than <b>${lp}%</b> of the other nations in the region.</p>`:`<p class="wst-cmp">Less equal than <b>${mp}%</b> of the other nations in the region.</p>`;}
  return `<section class="st-card wst-card" aria-labelledby="wst-h"><h3 class="st-h" id="wst-h">Wealth staircase</h3>
    <div class="wst-feat"><div class="wst-fig">${stairSVG(x,sh,sig,R,anim,inc,cur)}</div>
    <div class="wst-side"><p class="fp-read">${rd}</p>${cmp}
      <ul class="wst-lg">${rows}<li class="wst-gi"><span>Gini coefficient <span class="fp-lob">(0 is perfectly equal)</span></span><b>${g.toFixed(2)}</b></li>${R.others>=3?`<li class="wst-gi"><span>Middle half of the region</span><b>${R.lo.toFixed(2)}–${R.hi.toFixed(2)}</b></li>`:''}</ul>
      <ul class="fp-keys wst-keys"><li><i class="wst-sw" aria-hidden="true"></i>${esc(n.name)}</li><li><i class="wst-sw-eq" aria-hidden="true"></i>Perfect equality</li>${R.others>=3?`<li><i class="wst-sw-band" aria-hidden="true"></i>Middle half of the region</li>`:''}</ul>
      <p class="hint">Each step is a fifth of the people, from the poorest on the left to the richest on the right, and rises by that fifth’s share of all income. In a perfectly equal nation every step would rise 20%, along the diagonal. Income Equality in the Census sets the shape.</p></div></div></section>`;
}
/* under the fingerprint card: before Our history and the history charts */
fpStats=(f=>function(tab,body,x,A){
  const out=f(tab,body,x,A);if(tab!=='overview')return out;
  try{
    const card=stairCard(x,A);if(!card)return out;
    const a=out.indexOf('<section class="st-card fp-card"'),e=a>=0?out.indexOf('</section>',a):-1;
    if(e>=0)return out.slice(0,e+10)+card+out.slice(e+10);
    const k=out.indexOf('<h3 class="st-h">History</h3>');return k>=0?out.slice(0,k)+card+out.slice(k):out+card;
  }catch(e){return out;}
})(fpStats);
/* a step and its row light up together */
function stairHi(e,on){
  const t=e.target,m=t&&t.closest&&t.closest('.wst-card [data-wst-k]');if(!m)return;
  const card=m.closest('.wst-card'),k=m.dataset.wstK;
  card.classList.toggle('hl',on);card.querySelectorAll('[data-wst-k]').forEach(q=>q.classList.toggle('on',on&&q.dataset.wstK===k));
}
document.addEventListener('pointerover',e=>stairHi(e,true));document.addEventListener('pointerout',e=>stairHi(e,false));
document.addEventListener('focusin',e=>stairHi(e,true));document.addEventListener('focusout',e=>stairHi(e,false));
for(const [k,v] of Object.entries({'Wealth staircase':'L’escalier des richesses','Perfect equality':'Égalité parfaite','Poorest':'Plus pauvres','Richest':'Plus riches',
  'People, from the poorest to the richest':'La population, des plus pauvres aux plus riches','Share of all income':'Part de tous les revenus',
  '(0 is perfectly equal)':'(0 : égalité parfaite)','Middle half of the region':'Moitié centrale de la région',
  'The richest fifth earns':'Le quintile le plus riche gagne','times as much as the poorest fifth.':'fois plus que le quintile le plus pauvre.',
  'The richest fifth and the poorest earn about the same.':'Le quintile le plus riche et le quintile le plus pauvre gagnent à peu près autant.',
  'More equal than':'Plus égalitaire que','Less equal than':'Moins égalitaire que','of the other nations in the region.':'des autres nations de la région.',
  'Each step is a fifth of the people, from the poorest on the left to the richest on the right, and rises by that fifth’s share of all income. In a perfectly equal nation every step would rise 20%, along the diagonal. Income Equality in the Census sets the shape.':'Chaque marche représente un quintile de la population, des plus pauvres à gauche aux plus riches à droite, et s’élève de la part de tous les revenus que gagne ce quintile. Dans une nation parfaitement égalitaire, chaque marche s’élèverait de 20 %, le long de la diagonale. L’Égalité des revenus du Recensement donne sa forme à l’escalier.'}))if(!(k in FR_UI))FR_UI[k]=v;

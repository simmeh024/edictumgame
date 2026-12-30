/*@lazy staff*/
/* ───────── the admin portal: do the numbers of the Airports work (30 December 2026; docs/air-routes.md) ─────────
   Idea 25 of the owner's second list: Statistics › Air. The figures are the server's (functions/stats-air.js, d.air, and
   every night h.air): who has an Airport and flies, the routes, the orders by air, the oil, the Tourism, fees and closures. */
const STA_KIND={pax:'Passenger routes',deal:'Trade by air',own:'Between a nation’s own cities',far:'Long haul'};
function stAir(d,R){
  const A=d.air;if(!A)return '<p class="hint">Refresh to see the Airports and their routes.</p>';if(!A.of)return '<p class="hint">No nation played here this week.</p>';
  if(!A.n&&!A.fly)return `<p class="hint">None of the ${stN(A.of)} nations that played this week has a finished Airport.</p>`;
  const B=BTIER.airport,L={...B[2].lines,...B[3].lines,...Object.fromEntries(Object.entries((B[4]||{}).lines||{}).map(([k,v])=>[k+'4',v]))},sum=o=>Object.values(o).reduce((a,v)=>a+v,0),routes=sum(A.r),oil=A.oil[0]+A.oil[1],each=(v,n)=>n?fmtAmt(v/n):'–';
  const row=(a,b,c)=>`<tr><td>${a}</td><td class="num"><b>${b}</b></td><td>${c}</td></tr>`,nights=(d.history||[]).filter(h=>h.air&&h.air.n),col=f=>nights.map(h=>[stDay(h.d),f(h.air),R[h.d]]),fees=Object.entries(A.fee).sort((p,q)=>p[0]-q[0]);
  return `${stSec('Airports and what flies from them',`The ${stN(A.of)} nations that played this week, each as its last save left it. Every route counts as flying: storms, wars and detours are not seen here, and joint air routes and shared airlines are ventures, not counted.`,
    `${stTbl([['What'],['Now',1],['']],[
      row('Nations with an Airport',stN(A.n),`${stPc(A.n,A.of)} of those that played`),
      row('Nations that fly',stN(A.fly),`${stPc(A.fly,A.n)} of those with an Airport`),
      row('Gates taken',stPc(A.g[0],A.g[1]),`${stN(A.g[0])} of ${stN(A.g[1])}`),
      row('Orders by air',stN(A.ord[0]),A.ord[0]?`over ${AIR_RULES.land} a day of a side, ${stN(A.ord[1])} units a day together, ${each(A.ord[1],A.ord[0])} each`:`over ${AIR_RULES.land} a day of a side; none yet`),
      row('Offers that wait',stN(A.q),'orders by air nobody has answered yet'),
      row('Oil burned a day',stN(Math.round(oil)),`${fmtAmt(A.oil[0])} for the distance, ${fmtAmt(A.oil[1])} for the cargo; ${each(oil,A.fly)} for a nation that flies`),
      row('Tourism from passengers',`+${fmtAmt(A.to[1])}`,A.to[0]?`${stN(A.to[0])} nations, ${each(A.to[1],A.to[0])} each; at most ${AIR_RULES.tour.max} for one`:'nobody yet'),
      row('Airlines designed',stN(A.al),`${stPc(A.al,A.n)} of the nations with an Airport`),
      row('Oil warnings now',stN(A.lo),`the stock lasts under ${AIR_RULES.low} days`)])}
    <div class="adst-grid sta-top"><div class="adst-fig"><h3>Routes by kind</h3><p class="hint">${stN(routes)} ${routes===1?'route':'routes'}.</p><div class="adst-rows">${Object.keys(STA_KIND).map(k=>stBar(esc(STA_KIND[k]),A.r[k]||0,routes)).join('')}</div></div>
    <div class="adst-fig"><h3>Airports by tier and line</h3><p class="hint">${stN(sum(A.t))} finished ${sum(A.t)===1?'Airport':'Airports'}.</p><div class="adst-rows">${stBar('Tier I, Airport',A.t[0],sum(A.t))}${Object.keys(L).map(k=>stBar(`Tier ${B[2].lines[k]?'II':B[3].lines[k]?'III':'IV'}, ${esc(L[k].n)}`,A.ln[k]||0,sum(A.t))).join('')}</div></div>
    <div class="adst-fig"><h3>Landing fees and closed airspace</h3><p class="hint">${stN(A.sh)} ${A.sh===1?'nation shuts':'nations shut'} others out.</p><div class="adst-rows">${fees.length?fees.map(([p,n])=>stBar(`A fee of ${stN(p)}%`,n,A.n)).join(''):'<p class="hint">Nobody asks a landing fee.</p>'}</div></div></div>`)}
    ${stSec('Night by night','Recorded every night from this tab’s release on. ◆ marks a day with a development news post.',nights.length>1?`<div class="adst-grid">${stCols('Routes','All kinds together.',col(a=>sum(a.r)),'routes')}${stCols('Orders by air','Units a day on orders over what land and sea carry.',col(a=>a.ord[1]),'units')}${stCols('Oil burned','A day, for the distance and the cargo.',col(a=>Math.round(a.oil[0]+a.oil[1])),'oil')}${stCols('Tourism','What passengers bring all nations together.',col(a=>Math.round(a.to[1])),'Tourism')}</div>`:'<p class="hint">The charts start once two nights are recorded.</p>')}`;
}
ST_TABS.splice(ST_TABS.findIndex(t=>t[0]==='stocks')+1,0,['air','Air']);
ST_GLOSSARY.air='world.air: Airports of the nations played in the last 7 days (of): n nations with one, fly with a route, t Airports of tier I, II, III, IV, ln by line (hub4 and grand4 are tier IV’s), g [gates taken, gates], r routes by kind, q offers of orders waiting, ord [orders over 100 a day, their units], u units a day by air, oil [distance, cargo], to [nations, their Tourism from passengers], al airlines designed, fee percent → nations, sh nations with a closed airspace, lo oil warnings. history[].air is the same night by night.';
/*@lazy-end*/

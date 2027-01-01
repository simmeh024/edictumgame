/* ───────── How to play: tables and small drawings (1 January 2027; docs/help.md) ─────────
   Beside a topic's words, the figures in them at a glance. Each is worked out from the rules the game itself uses, so a
   change to a rule changes its table: HELP_TAB[topic] = {t: its title, f: n => what stands under it, a: 'top' to stand
   before the topic's text}. Drawings are flat: two colours of the page and no shading. */
/*@lazy help*/
const helpTab=(h,rows,o)=>`<div class="help-tw"><table class="help-table"${o?` aria-label="${o}"`:''}><thead><tr>${h.map(x=>`<th scope="col"${x[0]==='#'?' class="num"':''}>${x.replace(/^#/,'')}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((x,i)=>i?`<td${h[i][0]==='#'?' class="num"':''}>${x}</td>`:`<th scope="row">${x}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
/* what a hex of each kind of land yields a day, on average on this region's map */
function helpLandRows(){
  const R=['food','timber','iron'],A=BIOME_NAME.map(()=>({n:0,food:0,timber:0,iron:0})),out=[];
  for(let c=0;c<MAP.N;c++)if(MAP.T[c]>=2){const a=A[BIOME[c]];if(!a)continue;a.n++;for(const r of R)a[r]+=CELL_RES[r][c];}
  A.forEach((a,b)=>{if(BIOME_NAME[b]&&a.n>20)out.push([esc(BIOME_NAME[b]),...R.map(r=>{const v=a[r]/a.n;return v>=.05?fmtAmt(v):'<span class="hint">–</span>';})]);});
  return out;
}
/* growth towards the room there is: quick, then slower as the land fills */
const helpGrowSVG=()=>{const W=560,H=190,f=x=>1/(1+Math.exp(-(x-.42)*9)),y=v=>150-v*112;let d='';for(let i=0;i<=40;i++){const x=i/40;d+=`${i?'L':'M'}${(44+x*480).toFixed(1)} ${y(f(x)).toFixed(1)}`;}
  return `<svg class="help-fig" viewBox="0 0 ${W} ${H}" role="img" aria-label="Population grows quickly at first and levels off at what the land can support"><path class="g" d="M44 ${y(1)}H524"/><path class="a" d="M44 20V150H534"/><path class="l" d="${d}"/><text x="48" y="${y(1)-8}">What your land can support</text><text x="44" y="172">Young: twice as fast</text><text x="524" y="172" text-anchor="end">Nearly full: slowly</text><text class="m" x="300" y="118">Your people</text></svg>`;};
/* the hours of a siege of a capital, on a line */
const helpSiegeSVG=()=>{const a=SIEGE_MS/3600e3,b=SIEGE_MAX/3600e3,X=h=>30+h/b*500;
  return `<svg class="help-fig" viewBox="0 0 560 104" role="img" aria-label="A siege of a capital: ${a} hours of waiting, then the assault may go in until hour ${b}"><rect class="w" x="${X(0)}" y="36" width="${X(a)-X(0)}" height="20"/><rect class="s" x="${X(a)}" y="36" width="${X(b)-X(a)}" height="20"/><path class="a" d="M${X(0)} 30V64M${X(a)} 30V64M${X(b)} 30V64"/><text x="${X(0)}" y="24">The siege begins</text><text x="${X(a)+4}" y="24">The assault may go in</text><text x="${X(0)}" y="82">0 hours</text><text x="${X(a)}" y="82" text-anchor="middle">${a} hours</text><text x="${X(b)}" y="82" text-anchor="end">${b} hours: the siege ends</text></svg>`;};
/* the twenty sides of the die, coloured by what they bring at a middling chance */
const helpDieSVG=()=>{const need=12,k=i=>i===1?'x':i===20||i>=need+6?'r':i>=need?'s':i>=need-4?'t':'w';
  return `<svg class="help-fig" viewBox="0 0 560 96" role="img" aria-label="Of twenty sides, one loses the party, six find nothing, four find traces, six make a discovery and three a remarkable one, when a 12 is needed">${Array.from({length:20},(_,j)=>{const i=j+1;return `<rect class="${k(i)}" x="${8+j*27.2}" y="14" width="24" height="24" rx="3"/><text class="c" x="${20+j*27.2}" y="31" text-anchor="middle">${i}</text>`;}).join('')}<text x="8" y="60">When a ${need} is needed:</text><g transform="translate(0 76)">${[['x','Lost',8],['w','Nothing',80],['t','Traces',178],['s','A discovery',268],['r','A remarkable one',400]].map(([c,l,x])=>`<rect class="${c}" x="${x}" y="0" width="12" height="12" rx="2"/><text x="${x+18}" y="11">${l}</text>`).join('')}</g></svg>`;};
const HELP_TAB={
  land:{t:'What a hex yields a day',f:()=>helpTab(['Land','#Food','#Timber','#Iron'],helpLandRows())+`<p class="hint">On average in ${REGION}, before cities, laws and research. Oil comes from deposits only.</p>`},
  pop:{t:'The milestones',f:n=>helpGrowSVG()+helpTab(['People','Rank','What opens'],MILESTONES.slice(1).map(m=>[fmtPopShort(m.p),m.t?esc(m.t):'<span class="hint">–</span>',esc(cap1(list(mileUnlocks(m,n))))]))},
  cities:{t:'When another city opens',f:()=>helpTab(['From','#Cities by population'],[1,2,4,6,8,10,15,20,28,35,43].filter(i=>i<=CITY_POP_AT.length).map(i=>[fmtPopShort(CITY_POP_AT[i-1])+' people',String(i+1)]))+'<p class="hint">Your first building, your first gold upgrade, your land and your colonies each open more on top.</p>'},
  'city-page':{t:'A city’s mood',f:()=>helpTab(['Mood','From','What it does'],CX_BANDS.map(b=>[esc(b[1]),String(b[0]),esc(b[4])]))},
  warehouses:{t:'A Warehouse, tier by tier',f:()=>helpTab(['Tier','#Room for each resource','#Added','#Hours of work'],WH_BONUS.map((v,i)=>[String(i+1),fmt0(v),'+'+fmt0(v-(WH_BONUS[i-1]||0)),String(WH_HOURS[i])]))},
  exp:{t:'The die',f:()=>helpDieSVG()+helpTab(['Land','#To beat'],Object.entries(SITE_DC).sort((a,b)=>a[1]-b[1]).map(([k,v])=>[esc(cap1({arid:'dry land',islet:'islets',polder:'reclaimed land',mountain:'mountains'}[k]||k)),String(v)]))},
  covert:{t:'The operations, side by side',f:()=>helpTab(['Operation','#Starts at','Costs','What it does'],CV_KEYS.map(k=>CV_KINDS[k]).map(K=>[esc(K.n),K.base+'%',esc(costText(K.cost)),esc(helpFirst(K.d))]))},
  research:{t:'Your laboratory grows',f:n=>helpTab(['Institution','Opens with','#Credits a day'],RS_INST.map((x,i)=>{const N=RS_INST_NEED[i-1];return [esc(cap1(n?rsInstName(n,i):x[0])),!N?'The petition':`Tier ${roman(N[0])}${N[1]&&N[1]===N[0]?' in three categories':N[1]?` in one category, ${roman(N[1])} in ${N[2]?'two others':'another'}`:' in one category'}`,x[1]?'+'+fmt0(x[1]):'<span class="hint">–</span>'];}))},
  airroutes:{t:'An Airport, tier by tier',f:()=>helpTab(['Tier','#Gates','#How far it reaches'],[1,2,3,4].map(t=>[`${TIER_ROMAN[t]||t}: ${t===1?esc(BUILDINGS.airport.n):esc(bTier('airport',t).n)}`,String(AIR_RULES.gates[t]),t>3?'Other regions too':t>2?'The whole region':`${AIR_RULES.range[t]} hexes`]))},
  'war-sieges':{t:'How long a siege stands',f:()=>helpSiegeSVG()+helpTab(['What is besieged','Before the assault','Then open for'],[['A capital',`${SIEGE_MS/3600e3} hours`,`${(SIEGE_MAX-SIEGE_MS)/3600e3} hours`]].concat([[.5,'A city of under a million'],[2,'A city of one to three million'],[5,'A city of over three million']].map(([p,l])=>[l,csgDurWord(csgMsFor(p)),`${CSG_HOLD/3600e3} hours`]))),a:'top'}
};
function helpTable(k,n){
  const X=Object.hasOwn(HELP_TAB,k)?HELP_TAB[k]:null;if(!X)return '';
  try{return `<div class="hp-tab"><h3 class="help-h3">${X.t}</h3>${X.f(n)}</div>`;}catch(e){console.warn('guide table',k,e);return '';}
}
/*@lazy-end*/
